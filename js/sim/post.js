import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

/*
 * Chromatic aberration + film grain.
 *
 * Sits between bloom and output so it smears the bloom too, which is what makes
 * it read as camera glass rather than as a filter laid over the top.
 *
 * The grain is MULTIPLICATIVE, which matters more than it sounds. This pass
 * runs before OutputPass, so it works in linear light, and this scene is almost
 * entirely near-black: the background is only (0, 0.006, 0.021) in linear.
 * Additive grain of even a few hundredths is therefore larger than the signal
 * it sits on, and the linear->sRGB encode downstream expands that difference
 * dramatically — a +/-0.015 additive term lands as roughly +/-33/255 on screen,
 * loudest precisely where the picture is darkest. That reads as television
 * static over the whole page.
 *
 * Scaling the colour instead makes the grain proportional to the light already
 * there, which is what film actually does — grain lives in the midtones and
 * cannot exist in an unexposed black. It is zero at black by construction, so
 * there is no threshold to tune and no way for it to creep back into the deep
 * water.
 */
const ChromaticShader = {
    uniforms: {
        tDiffuse: { value: null },
        uAmount: { value: 0.0030 },
        // Fractional modulation of the colour already there, not an absolute
        // offset — see the note above.
        uGrain: { value: 0.10 },
        uVignette: { value: 0.34 },
        uTime: { value: 0 }
    },
    vertexShader: /* glsl */`
        varying vec2 vUv;
        void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
    `,
    fragmentShader: /* glsl */`
        uniform sampler2D tDiffuse;
        uniform float uAmount;
        uniform float uGrain;
        uniform float uVignette;
        uniform float uTime;
        varying vec2 vUv;

        // Hashed on integer pixel coordinates rather than scaled UVs, and
        // without sin(). The sin-based hash is poorly distributed, and feeding
        // it a smoothly varying value like vUv * 917 makes neighbouring pixels
        // land on correlated inputs — the result is a structured moire that
        // reads as a woven fabric laid over the picture rather than as grain.
        float hash21(vec2 p) {
            vec3 p3 = fract(vec3(p.xyx) * 0.1031);
            p3 += dot(p3, p3.yzx + 33.33);
            return fract((p3.x + p3.y) * p3.z);
        }

        void main() {
            vec2 d = vUv - 0.5;
            float r2 = dot(d, d);

            // Zero at the centre, growing toward the edges, like a real lens.
            vec2 off = d * uAmount * r2 * 4.0;

            vec4 c = texture2D(tDiffuse, vUv);
            c.r = texture2D(tDiffuse, vUv + off).r;
            c.b = texture2D(tDiffuse, vUv - off).b;

            c.rgb *= 1.0 - uVignette * r2;

            // Multiplicative: scales what is already there, so a black pixel
            // stays exactly black no matter what the noise value is.
            float n = hash21(gl_FragCoord.xy + fract(uTime) * 311.7) - 0.5;
            c.rgb *= 1.0 + n * uGrain;

            gl_FragColor = c;
        }
    `
};

export function createComposer(renderer, scene, camera, width, height, pixelRatio) {
    // OutputPass reads these; RenderPass does NOT apply tone mapping when
    // composing, so nothing else in the chain should tone map either.
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const composer = new EffectComposer(renderer);
    composer.setPixelRatio(pixelRatio);
    composer.setSize(width, height);

    composer.addPass(new RenderPass(scene, camera));

    // Threshold operates on PRE-tone-map LINEAR luminance, so the sRGB
    // intuition of ~0.85 is far too high and nothing would bloom at all.
    const bloom = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        0.62,  // strength
        0.75,  // radius
        0.28   // threshold
    );
    composer.addPass(bloom);

    const chroma = new ShaderPass(ChromaticShader);
    composer.addPass(chroma);

    // MUST be last. OutputPass does tone mapping AND the linear -> sRGB
    // conversion; the composer's intermediate targets are linear and
    // renderer.outputColorSpace does not touch them. Omit it and the page
    // renders raw linear values: dark, desaturated and flat, in a way that
    // looks like a shading bug but is not.
    composer.addPass(new OutputPass());

    return { composer, bloom, chroma };
}
