import { VALUE_NOISE_2D } from './noise.js';

/*
 * Fish vertex shader.
 *
 * Everything the CPU used to do per fish — position, orientation, scale, tail
 * animation — happens here, for all 8192 in one draw call. The CPU touches
 * nothing per instance after startup.
 */
export const fishVertex = /* glsl */`
uniform sampler2D texturePosition;
uniform sampler2D textureVelocity;
uniform float uAmp;
uniform float uWaveLen;
uniform float uInvBodyLen;
uniform float uMaxSpeed;

attribute vec2 aRef;     // our texel in the simulation textures
attribute vec4 aParams;  // size, hue, phase offset, fin rate
attribute float aBody;   // 0 at snout, 1 at tail tip, linear in z

varying vec3  vNormal;
varying vec3  vViewDir;
varying float vExcite;
varying float vBody;
varying float vHue;
varying vec3  vWorld;
varying float vSpeed;

// fog:true gets us the USE_FOG define and the fog uniforms, but the pars chunks
// are ours to include — without them <fog_vertex> below assigns to an
// undeclared vFogDepth and the whole program silently fails to link.
#include <fog_pars_vertex>

void main() {
    vec4 P = texture2D(texturePosition, aRef);
    vec4 V = texture2D(textureVelocity, aRef);

    float speed = length(V.xyz);

    // --- orientation basis, no lookAt --------------------------------------
    // The epsilon guards a fish that has momentarily stopped: normalize(vec3(0))
    // is NaN, and one NaN vertex takes the whole instance off screen.
    vec3 fwd = normalize(V.xyz + vec3(0.0, 0.0, 1e-5));

    // Blend the up reference continuously rather than swapping it with an if().
    // A hard swap makes the fish snap 90 degrees around its own axis the
    // instant it crosses vertical, which is very visible in a flock this size.
    float k = smoothstep(0.88, 0.995, abs(fwd.y));
    vec3 upRef = normalize(mix(vec3(0.0, 1.0, 0.0), vec3(0.0, 0.0, 1.0), k));

    vec3 right = normalize(cross(upRef, fwd));
    vec3 up    = cross(fwd, right);          // already unit: both inputs unit and orthogonal

    // Column-major: basis * vec3(0,0,1) == fwd. Hence a +Z-facing geometry.
    mat3 basis = mat3(right, up, fwd);

    // --- tail wave ----------------------------------------------------------
    // Quadratic amplitude: exactly zero at the head, maximum at the tail tip.
    // The phase itself is integrated in the simulation, so changing speed
    // changes the rate of the wave and never introduces a discontinuity.
    float swim = 0.55 + 0.45 * clamp(speed / uMaxSpeed, 0.0, 1.0);

    // aParams.w varies the AMPLITUDE per fish, never the phase rate. Scaling
    // P.w would break continuity at the wrap: P.w is integrated modulo 2*PI, so
    // the moment it wraps to zero, a scaled copy jumps by 2*PI*(rate - 1) and
    // the tail visibly snaps once per swim cycle. Only the additive offset
    // aParams.z is safe to vary here.
    float amp  = uAmp * aBody * aBody * swim * aParams.w;
    float arg  = P.w + aParams.z - aBody * uWaveLen;
    float wave = sin(arg);

    vec3 p = position;
    p.x += amp * wave;

    // --- normals ------------------------------------------------------------
    // The wave is a pure shear (x, y, z) -> (x + f(z), y, z), so the correct
    // normal transform is its inverse transpose: n.z -= f'(z) * n.x.
    //
    // Skipping this is precisely what makes Fresnel rim lighting look wrong —
    // the rim stays welded to the undeformed silhouette while the body swims
    // out from underneath it.
    float dAmp   = 2.0 * uAmp * aBody * uInvBodyLen * swim * aParams.w;
    float fprime = dAmp * wave + amp * cos(arg) * (-uWaveLen * uInvBodyLen);

    vec3 n = normalize(vec3(normal.x, normal.y, normal.z - fprime * normal.x));

    // basis is orthonormal, so its inverse transpose is itself.
    vec3 worldN = basis * n;
    vec3 worldP = P.xyz + basis * (p * aParams.x);

    vec4 mvPosition = modelViewMatrix * vec4(worldP, 1.0);

    vNormal  = normalize(normalMatrix * worldN);
    vViewDir = normalize(-mvPosition.xyz);
    vExcite  = V.w;
    vBody    = aBody;
    vHue     = aParams.y;
    vWorld   = worldP;
    vSpeed   = clamp(speed / uMaxSpeed, 0.0, 1.0);

    gl_Position = projectionMatrix * mvPosition;

    #include <fog_vertex>
}
`;

/*
 * Fish fragment shader: deep-water bioluminescence.
 *
 * Near-black bodies that read as silhouettes, lit almost entirely by a Fresnel
 * rim. The rim shifts teal -> hot cyan with excitation, and bloom downstream
 * turns the bright rim pixels into actual glow.
 */
export const fishFragment = /* glsl */`
uniform float uTime;
uniform vec3  uGlowRest;
uniform vec3  uGlowHot;
uniform float uCausticK;

varying vec3  vNormal;
varying vec3  vViewDir;
varying float vExcite;
varying float vBody;
varying float vHue;
varying vec3  vWorld;
varying float vSpeed;

#include <fog_pars_fragment>

${VALUE_NOISE_2D}

void main() {
    vec3 N = normalize(vNormal);

    // The material is DoubleSide for the flat fins. Without this flip, every
    // back face reports a normal pointing away from the camera, dot(N, V) goes
    // negative, and the Fresnel term saturates — the whole fish lights up as if
    // it were all rim.
    if (!gl_FrontFacing) N = -N;

    vec3 Vd = normalize(vViewDir);

    float fres = pow(1.0 - clamp(dot(N, Vd), 0.0, 1.0), 2.6);

    // Darker than the fog, deliberately. The fog is the light source here: a
    // body darker than the water silhouettes against it at every distance,
    // which is what keeps the flock readable as it recedes. A body tinted to
    // roughly the fog colour — the intuitive choice — simply disappears.
    vec3 base = vec3(0.0006, 0.0028, 0.0055);

    // vExcite arrives already smoothed by the simulation, so the glow trails
    // the cursor and lingers for a moment after it has gone. Instantaneous
    // distance would read as a flashlight rather than as a living reaction.
    float hot = clamp(vExcite * 1.4 + vHue * 0.12, 0.0, 1.0);
    vec3 glow = mix(uGlowRest, uGlowHot, hot);

    // Accent the tail and fins so the silhouette stays legible against the fog.
    float edge = smoothstep(0.5, 1.0, vBody) * 0.75;

    // Idle bioluminescent pulse, desynchronised per fish by its hue seed.
    float pulse = 0.5 + 0.5 * sin(uTime * 1.3 + vHue * 42.0);

    // A dim key from above, so the body is not a flat cutout.
    float key = max(N.y, 0.0) * 0.35 + max(dot(N, normalize(vec3(0.4, 0.8, 0.5))), 0.0) * 0.25;

    // Caustics: two octaves of animated noise projected down the y axis and
    // masked to upward-facing surfaces, so light appears to come from above.
    float c = vnoise(vWorld.xz * 0.14 + uTime * 0.04)
            + 0.5 * vnoise(vWorld.xz * 0.31 - uTime * 0.07);
    float caust = pow(clamp(c * 0.66, 0.0, 1.0), 3.0) * max(N.y, 0.0) * uCausticK;

    // Rim and edge are pushed above 1.0 on purpose — that headroom is what the
    // bloom threshold picks up, and it is where the glow actually comes from.
    vec3 col = base
             + glow * fres * (1.5 + 1.3 * pulse + vExcite * 4.0)
             + glow * edge * (0.35 + vExcite * 2.5)
             + glow * key * 0.30
             + glow * vSpeed * 0.10
             + vec3(0.10, 0.35, 0.45) * caust;

    gl_FragColor = vec4(col, 1.0);

    #include <fog_fragment>
}
`;
