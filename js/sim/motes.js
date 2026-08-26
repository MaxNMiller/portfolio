import * as THREE from 'three';

import { MOTES_MAX } from './config.js';

/*
 * Particulate drifting in the water column.
 *
 * No GPGPU pass here: motes have no neighbour interaction, so their motion is a
 * closed-form function of time. A compute pass would be pure overhead. The
 * whole system is one static buffer plus a vertex shader, and the CPU touches
 * exactly one uniform per frame.
 */

const vertexShader = /* glsl */`
uniform float uTime;
uniform float uPixelRatio;
uniform float uBoxHalf;

attribute vec3 aSeed;

varying float vAlpha;
varying float vSeed;

void main() {
    vec3 p = position;

    // Slow rise plus a lazy lateral wander, all analytic.
    p.y += uTime * (0.35 + aSeed.x * 0.5);
    p.x += 1.4 * sin(uTime * (0.11 + aSeed.y * 0.09) + aSeed.z * 31.0);
    p.z += 1.4 * cos(uTime * (0.09 + aSeed.z * 0.11) + aSeed.y * 17.0);

    // Seamless wrap through the box. No respawn bookkeeping, no CPU work.
    p = mod(p + uBoxHalf, 2.0 * uBoxHalf) - uBoxHalf;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);

    // gl_PointSize is in DEVICE pixels, so it must be scaled by the pixel
    // ratio: without this motes are half size on a retina display and change
    // size whenever the quality tier changes the ratio.
    //
    // Clamped, because the 1/distance term runs away for a mote that drifts
    // right past the near plane — one unclamped particle becomes a dinner
    // plate, and the field stops reading as suspended silt and starts reading
    // as a starfield.
    float size = (0.7 + aSeed.x * 1.5) * (70.0 / max(-mv.z, 4.0));
    gl_PointSize = min(size, 9.0) * uPixelRatio;

    // Fade in from the fog rather than popping in at the far plane, and fade
    // back out very close up so nothing bright ever sits on the lens.
    vAlpha = smoothstep(120.0, 26.0, -mv.z)
           * smoothstep(3.0, 11.0, -mv.z)
           * (0.10 + aSeed.y * 0.24);
    vSeed = aSeed.z;

    gl_Position = projectionMatrix * mv;
}
`;

const fragmentShader = /* glsl */`
uniform float uTime;
uniform vec3  uColor;

varying float vAlpha;
varying float vSeed;

void main() {
    vec2 d = gl_PointCoord - 0.5;
    float r = length(d);
    if (r > 0.5) discard;

    // Soft core, and a slow individual twinkle.
    float core = smoothstep(0.5, 0.0, r);
    float twinkle = 0.65 + 0.35 * sin(uTime * (0.8 + vSeed * 1.4) + vSeed * 51.0);

    gl_FragColor = vec4(uColor, core * core * vAlpha * twinkle);
}
`;

export function createMotes(boxHalf, pixelRatio) {
    const positions = new Float32Array(MOTES_MAX * 3);
    const seeds = new Float32Array(MOTES_MAX * 3);

    for (let i = 0; i < MOTES_MAX; i++) {
        positions[i * 3 + 0] = (Math.random() * 2 - 1) * boxHalf;
        positions[i * 3 + 1] = (Math.random() * 2 - 1) * boxHalf;
        positions[i * 3 + 2] = (Math.random() * 2 - 1) * boxHalf;

        seeds[i * 3 + 0] = Math.random();
        seeds[i * 3 + 1] = Math.random();
        seeds[i * 3 + 2] = Math.random();
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3));

    const material = new THREE.ShaderMaterial({
        uniforms: {
            uTime: { value: 0 },
            uPixelRatio: { value: pixelRatio },
            uBoxHalf: { value: boxHalf },
            uColor: { value: new THREE.Color(0x7fd8e8) }
        },
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
    });

    const points = new THREE.Points(geometry, material);
    points.frustumCulled = false;

    // Tiers scale the count via drawRange rather than rebuilding the buffer.
    const setCount = (n) => geometry.setDrawRange(0, Math.min(n, MOTES_MAX));
    setCount(MOTES_MAX);

    return { points, geometry, material, setCount };
}
