import * as THREE from 'three';

/*
 * Cursor tracking: world position plus a smoothed velocity.
 *
 * Pointer Events, so mouse, touch and pen all take one path. The old
 * implementation bound mousemove/click only, which meant the info popup's
 * promise that you can "tap to attract the fish" was never true on a phone.
 */
export function createPointer(camera) {
    const world = new THREE.Vector3();
    const velocity = new THREE.Vector3();
    const instant = new THREE.Vector3();
    const prev = new THREE.Vector3();
    const hit = new THREE.Vector3();
    const zero = new THREE.Vector3();

    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);

    let lastMove = -1e9;
    let have = false;
    let amount = 0;
    let burst = 0;

    let enabled = true;

    function sample(clientX, clientY) {
        if (!enabled) return;

        ndc.set(
            (clientX / window.innerWidth) * 2 - 1,
            -(clientY / window.innerHeight) * 2 + 1
        );
        raycaster.setFromCamera(ndc, camera);

        // MUST be null-checked. A ray parallel to the plane returns null, hit
        // keeps its previous value in three but the guard is what matters: a
        // NaN reaching uMouse produces NaN accelerations, and the entire flock
        // vanishes permanently in a single frame.
        if (!raycaster.ray.intersectPlane(plane, hit)) return;
        if (!Number.isFinite(hit.x) || !Number.isFinite(hit.y) || !Number.isFinite(hit.z)) return;

        const now = performance.now();

        if (have) {
            const dt = Math.max((now - lastMove) / 1000, 1 / 240);
            instant.subVectors(hit, prev).divideScalar(dt);
            // Clamp teleports: alt-tab, window drags, and the first event after
            // the pointer re-enters the window all produce absurd deltas.
            if (instant.length() > 400) instant.setLength(400);
        } else {
            instant.set(0, 0, 0);
        }

        prev.copy(hit);
        world.copy(hit);
        lastMove = now;
        have = true;
    }

    function onMove(e) { sample(e.clientX, e.clientY); }

    function onDown(e) {
        sample(e.clientX, e.clientY);
        burst = 1;
    }

    function onLeave() { have = false; }

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerleave', onLeave, { passive: true });
    window.addEventListener('pointercancel', onLeave, { passive: true });

    /*
     * Called once per frame. Smoothing is framerate-independent — a fixed lerp
     * constant would make the cursor feel different at 30fps and 120fps.
     *
     * The idle decay is what stops a stationary cursor from swirling the water
     * forever: without it the last recorded velocity simply persists.
     */
    function update(dt) {
        const idle = (performance.now() - lastMove) > 90;
        const target = idle ? zero : instant;

        velocity.lerp(target, 1 - Math.exp(-dt * 12));

        const want = (have && !idle) ? 1 : 0;
        amount += (want - amount) * (1 - Math.exp(-dt * 4));

        // A click punches the influence up briefly, then decays back.
        if (burst > 0) {
            amount = Math.min(1.6, amount + burst * 0.9);
            burst = Math.max(0, burst - dt * 2.5);
        }
    }

    return {
        world,
        velocity,
        get amount() { return amount; },
        update,
        setEnabled(v) { enabled = v; if (!v) have = false; },
        dispose() {
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerdown', onDown);
            window.removeEventListener('pointerleave', onLeave);
            window.removeEventListener('pointercancel', onLeave);
        }
    };
}
