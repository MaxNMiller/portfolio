import * as THREE from 'three';

import { createFishGeometry, INV_BODY_LEN } from './fish-geometry.js';
import { fishVertex, fishFragment } from './shaders/fish.js';
import { SIM_W, SIM_H, COUNT, GLOW_REST, GLOW_HOT, MAX_SPEED } from './config.js';

/*
 * The flock: one draw call, 8192 instances.
 *
 * Mesh + InstancedBufferGeometry rather than InstancedMesh. InstancedMesh works
 * here, but it carries a mat4 instanceMatrix — 64 bytes per instance, 512KB —
 * that is bound every frame and completely unused, since every transform is
 * derived in the vertex shader from the simulation textures.
 */
export function createFlock(scale) {
    const base = createFishGeometry();

    const geometry = new THREE.InstancedBufferGeometry();
    geometry.index = base.index;
    geometry.setAttribute('position', base.attributes.position);
    geometry.setAttribute('normal', base.attributes.normal);
    geometry.setAttribute('aBody', base.attributes.aBody);
    geometry.instanceCount = COUNT;

    const refs = new Float32Array(COUNT * 2);
    const params = new Float32Array(COUNT * 4);

    for (let i = 0; i < COUNT; i++) {
        // The +0.5 puts us on the texel CENTRE. Without it, NearestFilter
        // rounding makes fish read a neighbour's row or column — worst at the
        // texture edges, and extremely hard to spot after the fact.
        refs[i * 2 + 0] = ((i % SIM_W) + 0.5) / SIM_W;
        refs[i * 2 + 1] = (Math.floor(i / SIM_W) + 0.5) / SIM_H;

        // Static per-fish traits live here, not in the simulation texture:
        // they never change, so spending a scarce .w channel on them would be
        // waste, and they cannot drift.
        // Wide size range on purpose: the big ones passing close to the camera
        // are what give the scene its sense of depth and scale.
        params[i * 4 + 0] = (0.9 + Math.random() * 1.4) * scale; // size
        params[i * 4 + 1] = Math.random();                          // hue seed
        params[i * 4 + 2] = Math.random() * Math.PI * 2;            // phase offset
        params[i * 4 + 3] = 0.8 + Math.random() * 0.45;             // tail amplitude
    }

    geometry.setAttribute('aRef', new THREE.InstancedBufferAttribute(refs, 2));
    geometry.setAttribute('aParams', new THREE.InstancedBufferAttribute(params, 4));

    // ShaderMaterial, not RawShaderMaterial: we want three's fog chunks and the
    // injected fogColor/fogDensity uniforms, the free matrix/attribute prefix,
    // and its precision qualifier — some mobile drivers default the fragment
    // stage to mediump, which turns world-space coordinates to mush.
    const uniforms = THREE.UniformsUtils.merge([
        THREE.UniformsLib.fog,
        {
            // Declared null and assigned after the merge: UniformsUtils.merge
            // CLONES every value, so a texture passed in here would become a
            // dead copy that never receives a simulation update.
            texturePosition: { value: null },
            textureVelocity: { value: null },

            uTime: { value: 0 },
            uAmp: { value: 0.16 },
            uWaveLen: { value: 5.0 },
            uInvBodyLen: { value: INV_BODY_LEN },
            uMaxSpeed: { value: MAX_SPEED * scale },
            uCausticK: { value: 0.55 },
            uGlowRest: { value: new THREE.Color(GLOW_REST) },
            uGlowHot: { value: new THREE.Color(GLOW_HOT) }
        }
    ]);

    uniforms.uGlowRest.value = new THREE.Color(GLOW_REST);
    uniforms.uGlowHot.value = new THREE.Color(GLOW_HOT);

    const material = new THREE.ShaderMaterial({
        uniforms,
        vertexShader: fishVertex,
        fragmentShader: fishFragment,
        fog: true,
        // Opaque, deliberately. 8192 transparent instances cannot be depth
        // sorted — they are a single draw call — and the glow comes from bloom
        // picking up bright rim pixels, not from blending.
        transparent: false,
        side: THREE.DoubleSide
    });

    const mesh = new THREE.Mesh(geometry, material);

    // The bounding sphere is computed from the BASE fish: radius ~1, at the
    // origin. Every real position lives in the vertex shader where the CPU
    // cannot see it, so as soon as the origin leaves the frustum three culls
    // the entire flock and the screen goes empty with nothing in the console.
    mesh.frustumCulled = false;
    geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);

    return { mesh, geometry, material };
}
