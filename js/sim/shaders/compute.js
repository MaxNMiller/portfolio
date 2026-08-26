/*
 * GPGPU compute passes.
 *
 * GLSL ES 1.00 — GPUComputationRenderer does not upgrade to GLSL3. That means
 * texture2D/gl_FragColor and, critically, CONSTANT loop bounds.
 *
 * GPUComputationRenderer prepends, for every declared dependency:
 *     uniform sampler2D texturePosition;
 *     uniform sampler2D textureVelocity;
 *     #define resolution vec2( 128.0, 64.0 )
 * Never redeclare those. A redefinition is a compile failure whose only symptom
 * is a black canvas and one easily-missed console warning. Note `resolution` is
 * a #define, not a uniform.
 */

import { SIMPLEX_3D, CURL_NOISE } from './noise.js';

const TAU = '6.283185307';

/*
 * Position pass: integrate velocity, wrap the tail phase, clamp to the world.
 */
export const positionFragment = /* glsl */`
uniform float uDt;
uniform float uBaseRate;
uniform float uSpeedRate;
uniform float uMaxR;

void main() {
    vec2 uv = gl_FragCoord.xy / resolution.xy;

    vec4 P = texture2D(texturePosition, uv);
    vec4 V = texture2D(textureVelocity, uv);

    vec3 pos = P.xyz + V.xyz * uDt;

    // Backstop. The soft return force in the velocity pass does the real work;
    // this only exists so a numerical excursion can never become permanent.
    float r = length(pos);
    if (r > uMaxR) pos *= uMaxR / r;

    // Tail phase.
    //
    // The swim frequency is integrated HERE as a rate, not computed in the
    // vertex shader as sin(uTime * f(speed)). That form produces a phase
    // discontinuity every time speed changes — tails visibly snap when the
    // flock accelerates, and it reads as a broken shader. Accumulating the
    // rate makes the wave C0-continuous by construction.
    //
    // mod() is not optional: an unwrapped accumulator burns through the float32
    // mantissa after ~20 minutes and the tails start to stutter.
    float speed = length(V.xyz);
    float phase = mod(P.w + uDt * (uBaseRate + speed * uSpeedRate), ${TAU});

    gl_FragColor = vec4(pos, phase);
}
`;

/*
 * Velocity pass: flocking, ambient current, containment, cursor vortex.
 *
 * SCHOOL is interpolated from JS because a `uniform int` loop bound will not
 * compile under GLSL ES 1.00.
 */
export function velocityFragment(schoolSize) {
    return /* glsl */`
#define SCHOOL ${schoolSize}

uniform float uDt;
uniform float uTime;

uniform float uSepR2;
uniform float uAliR2;
uniform float uCohR2;
uniform float uSepK;
uniform float uAliK;
uniform float uCohK;
uniform float uSeekK;
uniform float uLevelK;

uniform float uCurlK;
uniform float uNoiseScale;
uniform float uSoftR;
uniform float uReturnK;
uniform vec3  uRoam;

uniform vec3  uCamPos;
uniform float uCamClearR;
uniform float uCamClearK;

uniform vec3  uMouse;
uniform vec3  uMouseVel;
uniform float uMouseAmt;
uniform float uMouseR;
uniform float uPullK;
uniform float uSwirlK;
uniform float uOrbitK;
uniform float uSlowSpeed;
uniform float uFastSpeed;

uniform float uMinSpeed;
uniform float uMaxSpeed;
uniform float uDamping;

${SIMPLEX_3D}
${CURL_NOISE}

void main() {
    vec2 uv = gl_FragCoord.xy / resolution.xy;

    vec4 P = texture2D(texturePosition, uv);
    vec4 V = texture2D(textureVelocity, uv);
    vec3 pos = P.xyz;
    vec3 vel = V.xyz;

    vec3 sep = vec3(0.0);
    vec3 ali = vec3(0.0);
    vec3 coh = vec3(0.0);
    float nA = 0.0;
    float nC = 0.0;

    // One texture row is one school, so the neighbour scan is a 1D walk across
    // x at our own y. 128 iterations instead of 8192: ~3% of a brute-force
    // all-pairs pass, and the flocking inside a school is exact, not sampled.
    float row = uv.y;

    for (int i = 0; i < SCHOOL; i++) {
        vec2 nuv = vec2((float(i) + 0.5) / resolution.x, row);
        vec3 np = texture2D(texturePosition, nuv).xyz;

        vec3 d = pos - np;
        float d2 = dot(d, d);

        // d2 > 1e-6 skips ourselves without needing an index comparison.
        if (d2 > 1e-6 && d2 < uCohR2) {
            coh += np;
            nC += 1.0;

            if (d2 < uAliR2) {
                ali += texture2D(textureVelocity, nuv).xyz;
                nA += 1.0;
            }

            if (d2 < uSepR2) {
                sep += d * inversesqrt(d2) / (d2 + 0.05);
            }
        }
    }

    vec3 acc = sep * uSepK;
    if (nA > 0.0) acc += (ali / nA - vel) * uAliK;
    if (nC > 0.0) acc += (coh / nC - pos) * uCohK;

    // Each school drifts toward its own slowly wandering target, so schools
    // separate, roam, and swim through one another instead of settling into a
    // single static blob.
    float sid = uv.y * resolution.y;
    vec3 target = uRoam * vec3(
        sin(uTime * 0.051 + sid * 1.7),
        sin(uTime * 0.037 + sid * 2.3),
        cos(uTime * 0.043 + sid * 1.1)
    );
    acc += (target - pos) * uSeekK;

    // Ambient current.
    acc += curlNoise(pos * uNoiseScale + vec3(0.0, 0.0, uTime * 0.05)) * uCurlK;

    // Soft containment: exactly zero inside uSoftR, quadratic outside. C1
    // continuous, so there is no boundary to see — the flock simply never
    // wanders far, rather than bouncing off a box.
    float r = length(pos);
    float over = max(r - uSoftR, 0.0);
    acc -= (pos / max(r, 1e-4)) * over * over * uReturnK;

    // Keep fish roughly level. The vertex shader handles a vertical heading
    // gracefully, but fish that rarely swim straight up look far better.
    vec3 vdir = vel * inversesqrt(max(dot(vel, vel), 1e-6));
    acc.y -= vel.y * uLevelK * smoothstep(0.7, 1.0, abs(vdir.y));

    // Personal space around the viewer. Without it, schools sweeping past the
    // origin swim straight into the lens and a single fish fills a quarter of
    // the screen. Fish giving the camera a berth is also just what real fish
    // do, so the avoidance reads as behaviour rather than as a constraint.
    vec3 fromCam = pos - uCamPos;
    float camD = length(fromCam);
    float intrude = 1.0 - smoothstep(0.0, uCamClearR, camD);
    acc += (fromCam / max(camD, 1e-4)) * intrude * intrude * uCamClearK;

    // --- cursor: a vortex, not a point pull ------------------------------
    vec3 toM = uMouse - pos;
    float d = length(toM);
    vec3 dir = toM / max(d, 1e-4);

    // Gaussian falloff — smooth everywhere, no radius edge to see.
    float infl = exp(-(d * d) / (uMouseR * uMouseR));

    // Clamped here as well as on the CPU: one bad frame otherwise injects an
    // impulse the speed clamp cannot fully absorb.
    float mspd = min(length(uMouseVel), 400.0);

    // Drag the water along with the cursor: the component of its velocity
    // perpendicular to us. Equivalent to cross(cross(dir, v), dir).
    vec3 vperp = uMouseVel - dir * dot(uMouseVel, dir);

    // Plus a true vortex about the view axis, so the water visibly spins.
    vec3 tang = cross(vec3(0.0, 0.0, 1.0), dir);

    // Both terms above vanish when the cursor is still, which would leave a
    // slow hover as pure inward pull — the flock collapses onto the cursor and
    // piles up. A speed-independent orbit is what turns that collapse into a
    // circulating vortex the fish settle into instead.
    vec3 swirl = mix(tang * mspd, vperp, 0.6) + tang * uOrbitK;

    // A slow hover gathers the flock; a fast drag scatters it.
    float gather = mix(1.0, -1.4, smoothstep(uSlowSpeed, uFastSpeed, mspd));

    // Ease the pull off inside the core as well, so there is a size to the
    // vortex rather than a singularity at the cursor.
    float core = smoothstep(0.0, uMouseR * 0.55, d);

    acc += uMouseAmt * infl * (dir * gather * uPullK * core + swirl * uSwirlK);

    // --- integrate --------------------------------------------------------
    vel += acc * uDt;
    vel *= (1.0 - uDamping * uDt);

    float speed = length(vel);
    if (speed > uMaxSpeed) vel *= uMaxSpeed / speed;
    else if (speed < uMinSpeed && speed > 1e-4) vel *= uMinSpeed / speed;

    // Excitation, smoothed so the bioluminescence TRAILS the cursor by ~300ms
    // and lingers after it passes. Recomputing raw distance in the fragment
    // shader instead would read as a flashlight, not as a living reaction.
    float exc = mix(V.w,
                    clamp(infl * uMouseAmt * (0.5 + mspd * 0.02), 0.0, 1.0),
                    1.0 - exp(-uDt * 3.5));

    gl_FragColor = vec4(vel, exc);
}
`;
}
