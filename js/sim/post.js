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
 * it read as camera glass rather than as a filter laid over the top. The grain
 * term replaces the animated SVG noise layer this revamp removed, at a fraction
 * of the cost and in linear space, so it stays subtle.
 */
const ChromaticShader = {
    uniforms: {
        tDiffuse: { value: null },
        uAmount: { value: 0.0030 },
        uGrain: { value: 0.030 },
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

        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

        void main() {
            vec2 d = vUv - 0.5;
            float r2 = dot(d, d);

            // Zero at the centre, growing toward the edges, like a real lens.
            vec2 off = d * uAmount * r2 * 4.0;

            vec4 c = texture2D(tDiffuse, vUv);
            c.r = texture2D(tDiffuse, vUv + off).r;
            c.b = texture2D(tDiffuse, vUv - off).b;

            c.rgb *= 1.0 - uVignette * r2;
            c.rgb += (hash(vUv * 917.0 + fract(uTime) * 53.0) - 0.5) * uGrain;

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
