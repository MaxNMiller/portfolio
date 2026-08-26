import * as THREE from 'three';

/*
 * A low-poly fish, built along +Z, INDEXED.
 *
 * Along +Z matters: the vertex shader builds an orientation basis as
 * mat3(right, up, forward), and GLSL mat3 constructors are column-major, so the
 * third column maps local +Z onto the heading. A fish modelled along +X would
 * need a corrective rotation in the hot path for no reason.
 *
 * Indexing matters too: the geometry this replaces set only a position
 * attribute and never called setIndex, so 186 vertices were drawn as an
 * unindexed soup of triangles spanning body rings, tail and fins arbitrarily —
 * and computeVertexNormals() on that produces garbage.
 *
 * aBody runs 0 at the snout to 1 at the tail tip, LINEARLY in z. The vertex
 * shader differentiates the tail wave analytically to fix up normals, and a
 * linear aBody is what makes d(aBody)/dz the single constant uInvBodyLen.
 */

const Z_HEAD = 0.9;
const Z_TAIL = -0.5;
const TAIL_LEN = 0.42;
// Snout to tail tip. aBody spans exactly this, which is what makes
// d(aBody)/dz the single constant INV_BODY_LEN the vertex shader needs.
const BODY_SPAN = Z_HEAD - (Z_TAIL - TAIL_LEN);

export const INV_BODY_LEN = 1 / BODY_SPAN;

const RINGS = 9;
const SEGMENTS = 6;

const HALF_WIDTH = 0.13;
const HALF_HEIGHT = 0.30;

// Fat forward, tapering to a thin peduncle at the tail.
function profile(u) {
    return Math.pow(Math.sin(Math.PI * Math.pow(u, 0.75)), 0.8);
}

function bodyCoord(z) {
    return THREE.MathUtils.clamp((Z_HEAD - z) / BODY_SPAN, 0, 1);
}

export function createFishGeometry() {
    const positions = [];
    const bodies = [];
    const indices = [];

    const push = (x, y, z) => {
        positions.push(x, y, z);
        bodies.push(bodyCoord(z));
        return positions.length / 3 - 1;
    };

    // --- body: lofted rings ------------------------------------------------
    // SEGMENTS + 1 columns for SEGMENTS segments: the seam column is duplicated
    // so the ring closes without wrapping normals across it.
    const ringStart = [];

    for (let r = 0; r < RINGS; r++) {
        const u = r / (RINGS - 1);
        const z = THREE.MathUtils.lerp(Z_HEAD, Z_TAIL, u);
        const p = profile(u);

        ringStart.push(positions.length / 3);

        for (let s = 0; s <= SEGMENTS; s++) {
            const a = (s / SEGMENTS) * Math.PI * 2;
            push(Math.cos(a) * HALF_WIDTH * p, Math.sin(a) * HALF_HEIGHT * p, z);
        }
    }

    for (let r = 0; r < RINGS - 1; r++) {
        for (let s = 0; s < SEGMENTS; s++) {
            const a = ringStart[r] + s;
            const b = ringStart[r] + s + 1;
            const c = ringStart[r + 1] + s + 1;
            const d = ringStart[r + 1] + s;
            indices.push(a, b, d, b, c, d);
        }
    }

    // --- snout cap: fan to the head ring ------------------------------------
    const snout = push(0, 0, Z_HEAD + 0.08);
    for (let s = 0; s < SEGMENTS; s++) {
        indices.push(snout, ringStart[0] + s + 1, ringStart[0] + s);
    }

    // --- caudal fin ---------------------------------------------------------
    // Welded at the last ring's centre so the shear that bends the tail cannot
    // open a gap between fin and body.
    const peduncle = push(0, 0, Z_TAIL);
    const forkZ = Z_TAIL - TAIL_LEN;

    const tipUp = push(0, 0.30, forkZ);
    const notch = push(0, 0.0, Z_TAIL - TAIL_LEN * 0.55);
    const tipDown = push(0, -0.30, forkZ);

    // Single winding only. Emitting the reversed triangle as well would make
    // computeVertexNormals() average two opposed face normals into a zero
    // vector, and a zero normal reads as a fully-lit rim everywhere. The
    // material is DoubleSide and the fragment shader flips the normal on back
    // faces, so the fins are visible from either side regardless.
    indices.push(peduncle, tipUp, notch);
    indices.push(peduncle, notch, tipDown);

    // --- dorsal fin ---------------------------------------------------------
    const dA = push(0, HALF_HEIGHT * 0.55, 0.30);
    const dB = push(0, HALF_HEIGHT * 0.50, -0.22);
    const dC = push(0, HALF_HEIGHT * 1.55, -0.14);
    indices.push(dA, dB, dC);

    // --- ventral fin --------------------------------------------------------
    const vA = push(0, -HALF_HEIGHT * 0.50, 0.16);
    const vB = push(0, -HALF_HEIGHT * 0.45, -0.16);
    const vC = push(0, -HALF_HEIGHT * 1.15, -0.10);
    indices.push(vA, vC, vB);

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('aBody', new THREE.Float32BufferAttribute(bodies, 1));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();

    return geometry;
}
