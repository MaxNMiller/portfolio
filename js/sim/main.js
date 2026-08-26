import * as THREE from 'three';

import {
    SIM_W, SIM_H, COUNT, FIXED_DT, TIERS, MAX_TIER,
    DEEP, VOID, FOG_DENSITY, CAMERA_Z,
    prefersReducedMotion, isCoarsePointer
} from './config.js';
import { createSimulation } from './gpgpu.js';
import { createFlock } from './fish-material.js';
import { createMotes } from './motes.js';
import { createPointer } from './pointer.js';
import { createComposer } from './post.js';
import { createQuality } from './quality.js';

const canvas = document.getElementById('fishCanvas');

/*
 * Module scripts are deferred but still run before layout has necessarily
 * settled, and innerWidth/innerHeight can legitimately read 0 at that point.
 * Zero-sized render targets are silently incomplete: nothing draws, and the
 * only clue is a GL_INVALID_FRAMEBUFFER_OPERATION warning per frame.
 */
function viewport() {
    return {
        w: Math.max(window.innerWidth || document.documentElement.clientWidth || 0, 1),
        h: Math.max(window.innerHeight || document.documentElement.clientHeight || 0, 1)
    };
}

/*
 * A screen-space gradient matching the body background exactly, so the canvas
 * can be opaque. Transparency plus bloom is not viable: the blur mixes alpha-0
 * background texels into alpha-1 fish texels, and premultiplied compositing
 * turns that into grey halos and hard edges around every bright fish.
 */
function createBackdrop() {
    const material = new THREE.ShaderMaterial({
        uniforms: {
            uTop: { value: new THREE.Color(VOID) },
            uBottom: { value: new THREE.Color(DEEP) }
        },
        vertexShader: /* glsl */`
            varying vec2 vUv;
            void main() {
                vUv = uv;
                gl_Position = vec4(position.xy, 1.0, 1.0);
            }
        `,
        fragmentShader: /* glsl */`
            uniform vec3 uTop;
            uniform vec3 uBottom;
            varying vec2 vUv;
            void main() {
                gl_FragColor = vec4(mix(uBottom, uTop, vUv.y), 1.0);
            }
        `,
        depthTest: false,
        depthWrite: false
    });

    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    mesh.frustumCulled = false;
    mesh.renderOrder = -1;
    return mesh;
}

function fallback(message, err) {
    console.warn('[sim]', message, err || '');
    if (canvas) canvas.style.display = 'none';
}

function boot() {
    if (!canvas) return;

    let renderer;
    try {
        renderer = new THREE.WebGLRenderer({
            canvas,
            // Opaque: see createBackdrop().
            alpha: false,
            // EffectComposer renders offscreen, so canvas MSAA does nothing.
            antialias: false,
            powerPreference: 'high-performance'
        });
    } catch (err) {
        return fallback('WebGL unavailable.', err);
    }

    const coarse = isCoarsePointer();
    // Phones start mid-tier rather than earning their way down over the first
    // few seconds of a visit.
    let tier = coarse ? 1 : MAX_TIER;

    const view0 = viewport();
    let pixelRatio = Math.min(window.devicePixelRatio || 1, TIERS[tier].dpr);
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(view0.w, view0.h);

    const sim = createSimulation(renderer, TIERS[tier].cheapCurl);
    if (!sim) {
        renderer.dispose();
        if (renderer.forceContextLoss) renderer.forceContextLoss();
        return fallback('Falling back to the static background.');
    }

    const { gpu, posVar, velVar, scale } = sim;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(DEEP);
    scene.fog = new THREE.FogExp2(DEEP, FOG_DENSITY / scale);

    const camera = new THREE.PerspectiveCamera(62, view0.w / view0.h, 0.1, 400);
    camera.position.z = CAMERA_Z * scale;

    scene.add(createBackdrop());

    const flock = createFlock(scale);
    scene.add(flock.mesh);

    // Sized to the fogged-visible region rather than the whole world: motes
    // seeded out past the fog would just be invisible budget.
    const motes = createMotes(52 * scale, pixelRatio);
    motes.setCount(TIERS[tier].motes);
    scene.add(motes.points);

    const pointer = createPointer(camera);

    const { composer, bloom, chroma } = createComposer(
        renderer, scene, camera, view0.w, view0.h, pixelRatio
    );

    const velUniforms = velVar.material.uniforms;

    // --- quality ------------------------------------------------------------
    function applyTier(t) {
        const q = TIERS[t];
        const { w, h } = viewport();

        pixelRatio = Math.min(window.devicePixelRatio || 1, q.dpr);
        renderer.setPixelRatio(pixelRatio);
        composer.setPixelRatio(pixelRatio);

        bloom.enabled = q.bloom > 0;
        if (bloom.enabled) {
            bloom.resolution.set(w * q.bloom, h * q.bloom);
            bloom.setSize(w * q.bloom, h * q.bloom);
        }

        chroma.enabled = q.chroma;
        motes.setCount(q.motes);
        motes.material.uniforms.uPixelRatio.value = pixelRatio;
    }

    const quality = createQuality(tier, (t) => { tier = t; applyTier(t); });
    applyTier(tier);

    // --- lifecycle ----------------------------------------------------------
    // Panel pause and tab pause are tracked separately and OR'd: sharing one
    // flag means un-hiding the tab resumes the simulation behind an open panel.
    let panelPaused = false;
    let tabPaused = false;
    let alive = true;
    let raf = 0;
    let lastFrame = performance.now();
    let elapsed = 0;
    let reduced = prefersReducedMotion();

    const isPaused = () => panelPaused || tabPaused;

    function onSimEvent(e) {
        const paused = !!(e.detail && e.detail.paused);
        if (paused === panelPaused) return;
        panelPaused = paused;
        pointer.setEnabled(!isPaused());
        if (!isPaused()) resume();
    }

    function onVisibility() {
        tabPaused = document.hidden;
        if (!isPaused()) resume();
    }

    function resume() {
        // Both are required. Without the timestamp reset the first live frame
        // sees a multi-second delta, which snaps the curl field and teleports
        // the current; without the quality reset the paused window is scored as
        // 0fps and drops the page straight to the lowest tier.
        lastFrame = performance.now();
        quality.reset();

        // Under reduced motion there is no loop to repaint the canvas, and the
        // drawing buffer is not preserved — so once a panel has covered it,
        // there is no guarantee the still frame is still there when it fades
        // back in. Draw it again.
        if (reduced) renderStill();
    }

    function step(now) {
        const dt = Math.min((now - lastFrame) / 1000, 0.1);
        lastFrame = now;
        elapsed += dt;

        pointer.update(dt);

        velUniforms.uTime.value = elapsed;
        velUniforms.uMouse.value.copy(pointer.world);
        velUniforms.uMouseVel.value.copy(pointer.velocity);
        velUniforms.uMouseAmt.value = pointer.amount;

        // Fixed timestep, one compute per frame. Feeding the real delta into a
        // force integrator makes a single hitch multiply every acceleration by
        // that hitch, and the flock detonates.
        gpu.compute();

        // Reassigned every frame: GPUComputationRenderer ping-pongs between two
        // render targets, so a cached texture reference goes stale immediately.
        flock.material.uniforms.texturePosition.value =
            gpu.getCurrentRenderTarget(posVar).texture;
        flock.material.uniforms.textureVelocity.value =
            gpu.getCurrentRenderTarget(velVar).texture;
        flock.material.uniforms.uTime.value = elapsed;

        motes.material.uniforms.uTime.value = elapsed;
        chroma.uniforms.uTime.value = elapsed;

        composer.render();
    }

    function frame(now) {
        if (!alive) return;
        raf = requestAnimationFrame(frame);

        if (isPaused()) {
            // Keep the clock current, or resuming looks like a teleport.
            lastFrame = now;
            return;
        }

        step(now);
        quality.sample(now);
    }

    // --- reduced motion -----------------------------------------------------
    // Render exactly one frame and stop: a still, fully lit shoal with no
    // motion at all.
    //
    // The flock has to be settled first. Straight off the seed data the schools
    // are still in their starting clusters, so a single compute would freeze
    // the one arrangement that does not look like a shoal. Stepping the
    // simulation forward before the only frame anyone sees costs about 50ms
    // once, and is invisible — there is still no animation.
    let settled = false;

    function renderStill() {
        if (!settled) {
            velUniforms.uMouseAmt.value = 0;
            for (let i = 0; i < 700; i++) {
                elapsed += FIXED_DT;
                velUniforms.uTime.value = elapsed;
                gpu.compute();
            }
            settled = true;
        } else {
            gpu.compute();
        }

        flock.material.uniforms.texturePosition.value =
            gpu.getCurrentRenderTarget(posVar).texture;
        flock.material.uniforms.textureVelocity.value =
            gpu.getCurrentRenderTarget(velVar).texture;
        flock.material.uniforms.uTime.value = elapsed;
        motes.material.uniforms.uTime.value = elapsed;
        composer.render();
    }

    function start() {
        if (reduced) {
            chroma.enabled = false;
            renderStill();
            return;
        }
        alive = true;
        lastFrame = performance.now();
        quality.reset();
        raf = requestAnimationFrame(frame);
    }

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMotionChange = () => {
        reduced = motionQuery.matches;
        cancelAnimationFrame(raf);
        if (reduced) { renderStill(); } else { chroma.enabled = TIERS[tier].chroma; start(); }
    };
    if (motionQuery.addEventListener) motionQuery.addEventListener('change', onMotionChange);

    // --- resize -------------------------------------------------------------
    // Debounced: composer.setSize reallocates every internal target, including
    // bloom's five mip levels, and a window drag fires resize continuously.
    let resizeTimer = 0;

    function doResize() {
        const { w, h } = viewport();

        // Re-read devicePixelRatio here. The old code called setSize without
        // ever re-applying it, so dragging the window to a display with a
        // different scale factor left a stale drawing buffer.
        pixelRatio = Math.min(window.devicePixelRatio || 1, TIERS[tier].dpr);

        camera.aspect = w / h;
        camera.updateProjectionMatrix();

        renderer.setPixelRatio(pixelRatio);
        renderer.setSize(w, h);

        composer.setPixelRatio(pixelRatio);
        composer.setSize(w, h);

        if (bloom.enabled) {
            bloom.resolution.set(w * TIERS[tier].bloom, h * TIERS[tier].bloom);
            bloom.setSize(w * TIERS[tier].bloom, h * TIERS[tier].bloom);
        }

        motes.material.uniforms.uPixelRatio.value = pixelRatio;
        // Keep the aberration the same physical width regardless of resolution.
        chroma.uniforms.uAmount.value = 0.0030 * (1920 / Math.max(w, 1));

        if (reduced) renderStill();
    }

    function onResize() {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(doResize, 120);
    }

    // --- context loss -------------------------------------------------------
    // A sleeping laptop triggers this. Without a handler the canvas simply
    // freezes with no indication of why.
    function onContextLost(e) {
        e.preventDefault();
        alive = false;
        cancelAnimationFrame(raf);
    }

    function onContextRestored() {
        console.warn('[sim] WebGL context restored; reloading the simulation.');
        window.location.reload();
    }

    // A window resize event covers the common case and is the only signal for a
    // devicePixelRatio change. It is not sufficient on its own: if the viewport
    // measures zero when this module runs — which does happen, and leaves every
    // render target 1x1 — nothing guarantees a resize event ever arrives to
    // correct it. ResizeObserver fires on the layout change itself, so the
    // simulation recovers from a zero-sized start without needing one.
    window.addEventListener('resize', onResize);

    let sizeObserver = null;
    if (window.ResizeObserver) {
        sizeObserver = new ResizeObserver(onResize);
        sizeObserver.observe(document.documentElement);
    } else {
        window.addEventListener('load', doResize, { once: true });
    }

    document.addEventListener('portfolio:sim', onSimEvent);
    document.addEventListener('visibilitychange', onVisibility);
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    // Read by js/ui.js for the info popup's live readout, null-checked there so
    // a simulation that failed to start costs nothing.
    window.PortfolioSim = {
        stats: () => ({
            boids: COUNT,
            schools: SIM_H,
            perSchool: SIM_W,
            fps: quality.fps,
            tier,
            precision: sim.precision
        }),
        destroy
    };

    function destroy() {
        alive = false;
        cancelAnimationFrame(raf);
        clearTimeout(resizeTimer);

        window.removeEventListener('resize', onResize);
        if (sizeObserver) sizeObserver.disconnect();
        document.removeEventListener('portfolio:sim', onSimEvent);
        document.removeEventListener('visibilitychange', onVisibility);
        canvas.removeEventListener('webglcontextlost', onContextLost);
        canvas.removeEventListener('webglcontextrestored', onContextRestored);
        if (motionQuery.removeEventListener) motionQuery.removeEventListener('change', onMotionChange);

        pointer.dispose();
        gpu.dispose();
        if (composer.dispose) composer.dispose();
        flock.geometry.dispose();
        flock.material.dispose();
        motes.geometry.dispose();
        motes.material.dispose();
        renderer.dispose();
        if (renderer.forceContextLoss) renderer.forceContextLoss();
    }

    start();
}

boot();
