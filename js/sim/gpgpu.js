import * as THREE from 'three';
import { GPUComputationRenderer } from 'three/addons/misc/GPUComputationRenderer.js';

import {
    SIM_W, SIM_H, FIXED_DT, SOFT_RADIUS, MAX_RADIUS, SEED_RADIUS, Y_FLATTEN, CAMERA_Z,
    MIN_SPEED, MAX_SPEED
} from './config.js';
import { positionFragment, velocityFragment } from './shaders/compute.js';

/*
 * Seed the flock clustered by school, one texture row each.
 *
 * Seeding uniformly at random instead leaves every school fully interleaved,
 * and they spend the first half-minute of the page's life untangling.
 *
 * `scale` shrinks the world on the half-float path (see boot() below).
 */
function seedPositions(texture, scale) {
    const a = texture.image.data;

    for (let s = 0; s < SIM_H; s++) {
        // School centres spread through a VOLUME, not over a sphere's surface:
        // the camera sits inside this water, so a shell would leave the middle
        // distance empty and put most of the flock behind the viewer.
        // Flattened on y so it reads as a body of water rather than a ball.
        const phi = Math.acos(1 - 2 * (s + 0.5) / SIM_H);
        const th = Math.PI * (1 + Math.sqrt(5)) * s;
        // Cube root gives uniform density per unit volume. No inner floor: a
        // floor hollows out the middle of the sphere, and the middle is
        // precisely where the camera sits and the only part the fog lets you
        // see — the flock would be entirely invisible.
        const rad = SEED_RADIUS * scale * Math.cbrt(Math.random());

        const cx = rad * Math.sin(phi) * Math.cos(th);
        const cy = rad * Y_FLATTEN * Math.cos(phi);
        const cz = rad * Math.sin(phi) * Math.sin(th);

        for (let i = 0; i < SIM_W; i++) {
            const k = (s * SIM_W + i) * 4;
            a[k + 0] = cx + (Math.random() - 0.5) * 16 * scale;
            a[k + 1] = cy + (Math.random() - 0.5) * 9 * scale;
            a[k + 2] = cz + (Math.random() - 0.5) * 16 * scale;
            a[k + 3] = Math.random() * Math.PI * 2; // tail phase
        }
    }
}

function seedVelocities(texture, scale) {
    const a = texture.image.data;

    for (let s = 0; s < SIM_H; s++) {
        // Give every school a shared heading so it starts out already coherent.
        const hx = Math.random() * 2 - 1;
        const hy = (Math.random() * 2 - 1) * 0.3;
        const hz = Math.random() * 2 - 1;
        const hl = Math.hypot(hx, hy, hz) || 1;

        for (let i = 0; i < SIM_W; i++) {
            const k = (s * SIM_W + i) * 4;
            const sp = (5 + Math.random() * 3) * scale;
            a[k + 0] = (hx / hl) * sp + (Math.random() - 0.5) * scale;
            a[k + 1] = (hy / hl) * sp + (Math.random() - 0.5) * 0.4 * scale;
            a[k + 2] = (hz / hl) * sp + (Math.random() - 0.5) * scale;
            a[k + 3] = 0; // excitation
        }
    }
}

function build(renderer, dataType, scale, cheapCurl) {
    const gpu = new GPUComputationRenderer(SIM_W, SIM_H, renderer);

    // Must be set before createTexture().
    gpu.setDataType(dataType);

    const dtPos = gpu.createTexture();
    const dtVel = gpu.createTexture();
    seedPositions(dtPos, scale);
    seedVelocities(dtVel, scale);

    let velSrc = velocityFragment(SIM_W);
    if (cheapCurl) velSrc = '#define CHEAP_CURL\n' + velSrc;

    const posVar = gpu.addVariable('texturePosition', positionFragment, dtPos);
    const velVar = gpu.addVariable('textureVelocity', velSrc, dtVel);

    gpu.setVariableDependencies(posVar, [posVar, velVar]);
    gpu.setVariableDependencies(velVar, [posVar, velVar]);

    // Object.assign, not replacement: the uniforms object already holds the
    // samplers GPUComputationRenderer injected for the dependencies above.
    Object.assign(posVar.material.uniforms, {
        uDt: { value: FIXED_DT },
        uBaseRate: { value: 4.0 },
        uSpeedRate: { value: 1.6 },
        uMaxR: { value: MAX_RADIUS * scale }
    });

    Object.assign(velVar.material.uniforms, {
        uDt: { value: FIXED_DT },
        uTime: { value: 0 },

        // Separation reaches further than you would expect for a school this
        // size, and that is the point: it sets the equilibrium spacing, and
        // therefore how far a school of 128 spreads. Tighter values collapse
        // each school into a dense bait ball with large voids between them.
        uSepR2: { value: 9.5 * 9.5 * scale * scale },
        uAliR2: { value: 15.0 * 15.0 * scale * scale },
        uCohR2: { value: 17.0 * 17.0 * scale * scale },
        uSepK: { value: 30.0 },
        uAliK: { value: 2.4 },
        uCohK: { value: 0.30 },
        // Weak on purpose. The per-school target is a spring to a single point;
        // anything stronger overwhelms separation and packs the school into a
        // dense ball instead of letting it spread into a shoal.
        uSeekK: { value: 0.03 },
        uLevelK: { value: 1.8 },

        uCurlK: { value: 3.2 },
        uNoiseScale: { value: 0.021 / scale },
        uSoftR: { value: SOFT_RADIUS * scale },
        uReturnK: { value: 0.55 },
        uRoam: {
            value: new THREE.Vector3(
                SEED_RADIUS * 0.82 * scale,
                SEED_RADIUS * Y_FLATTEN * 0.9 * scale,
                SEED_RADIUS * 0.82 * scale
            )
        },

        uCamPos: { value: new THREE.Vector3(0, 0, CAMERA_Z * scale) },
        uCamClearR: { value: 13.0 * scale },
        uCamClearK: { value: 46.0 },

        uMouse: { value: new THREE.Vector3(0, 0, 0) },
        uMouseVel: { value: new THREE.Vector3(0, 0, 0) },
        uMouseAmt: { value: 0 },
        uMouseR: { value: 24.0 * scale },
        uPullK: { value: 15.0 },
        uSwirlK: { value: 1.1 },
        uOrbitK: { value: 16.0 },
        uSlowSpeed: { value: 3.0 },
        uFastSpeed: { value: 45.0 },

        uMinSpeed: { value: MIN_SPEED * scale },
        uMaxSpeed: { value: MAX_SPEED * scale },
        uDamping: { value: 0.35 }
    });

    // NearestFilter is what GPUComputationRenderer sets and what we want: the
    // render material samples exact texel centres, and linear filtering of
    // float textures needs OES_texture_float_linear, which is not guaranteed.
    posVar.wrapS = posVar.wrapT = THREE.ClampToEdgeWrapping;
    velVar.wrapS = velVar.wrapT = THREE.ClampToEdgeWrapping;

    return { gpu, posVar, velVar };
}

/*
 * Build the simulation, degrading rather than failing.
 *
 * float32 -> half-float at half world scale -> null (caller tears down WebGL
 * and leaves the CSS gradient standing).
 *
 * gpu.init() RETURNS an error string; it does not throw. Ignoring the return
 * value is how you end up with all 8192 boids stacked at the origin.
 */
export function createSimulation(renderer, cheapCurl) {
    const hasFloatRender = renderer.capabilities.isWebGL2 &&
        renderer.extensions.has('EXT_color_buffer_float');

    if (hasFloatRender) {
        const sim = build(renderer, THREE.FloatType, 1.0, cheapCurl);
        const err = sim.gpu.init();
        if (err === null) return { ...sim, scale: 1.0, precision: 'float32' };

        console.warn('[sim] float32 GPGPU unavailable:', err);
        sim.gpu.dispose();
    }

    // fp16 carries ~11 mantissa bits, so at |pos| ~ 70 the representable step is
    // ~0.06 world units and positions visibly stair-step. Halving the world
    // radius halves the step; the camera moves in to match.
    const half = build(renderer, THREE.HalfFloatType, 0.5, true);
    const err = half.gpu.init();
    if (err === null) return { ...half, scale: 0.5, precision: 'float16' };

    console.warn('[sim] GPGPU unavailable:', err);
    half.gpu.dispose();
    return null;
}
