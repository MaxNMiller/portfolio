/*
 * Simulation constants.
 *
 * The texture is 128x64 and stays that way at every quality tier: one row is
 * one school, so W is the school size and H is the school count. 8192 boids,
 * always — the tiers scale pixel ratio and post-processing, never the flock.
 */

// Simulation texture. W must match SCHOOL in the velocity shader's #define.
export const SIM_W = 128;
export const SIM_H = 64;
export const COUNT = SIM_W * SIM_H;

// Fixed timestep. Variable dt in a force-integrating GPGPU sim is a blowup
// generator: one 400ms hitch multiplies every acceleration by 400ms and the
// flock detonates past the soft radius into the huge quadratic return force.
export const FIXED_DT = 1 / 60;

// World. No hard boundary — SOFT_RADIUS is where a gentle quadratic return
// force begins, MAX_RADIUS is a backstop clamp that nothing should ever reach.
//
// Deliberately large: the camera sits inside this water, and 8192 fish in a
// tight volume is an opaque wall rather than a shoal. Spread thin and let the
// fog decide how many are actually visible.
export const SOFT_RADIUS = 138;
export const MAX_RADIUS = 195;

// Radius the flock is seeded across, and the reach of each school's wander.
// This is the density knob: the camera sits at the centre, and the fog decides
// how far you can see, so spreading 8192 fish wider is what turns a bait ball
// you are trapped inside into a shoal you are watching.
export const SEED_RADIUS = 128;
// Vertical squash — the volume should read as a body of water, not a ball.
export const Y_FLATTEN = 0.34;

// Palette, matched to the site (css/work.css --deep / --accent).
export const DEEP = 0x001428;
export const VOID = 0x000000;
export const GLOW_REST = 0x0f6f78; // teal, idle bioluminescence
export const GLOW_HOT = 0x64f0ff; // hot cyan, excited by the cursor

// Tuned so fish beyond roughly 60 units have faded into the deep. This is what
// keeps the flock from reading as a wall: it sets how many of the 8192 are
// visible at once, and it gives the scene its depth.
export const FOG_DENSITY = 0.022;

export const CAMERA_Z = 30;

// Shared by the simulation's velocity clamp and by the vertex shader, which
// normalises speed against it to drive the swim rate. They must be the same
// number: if they drift apart the tails animate against a scale the fish never
// actually reach.
export const MIN_SPEED = 3.5;
export const MAX_SPEED = 13.0;

// Quality tiers. Index into TIERS; 3 is full quality.
export const TIERS = [
    { dpr: 0.75, bloom: 0.0, chroma: false, motes: 0, cheapCurl: true },
    { dpr: 1.0, bloom: 0.5, chroma: false, motes: 400, cheapCurl: true },
    { dpr: 1.5, bloom: 0.6, chroma: true, motes: 800, cheapCurl: false },
    { dpr: 2.0, bloom: 1.0, chroma: true, motes: 1500, cheapCurl: false }
];

export const MAX_TIER = TIERS.length - 1;

export const MOTES_MAX = 1500;

export function prefersReducedMotion() {
    return window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function isCoarsePointer() {
    return (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
        navigator.maxTouchPoints > 0;
}
