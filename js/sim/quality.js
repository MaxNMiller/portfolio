import { MAX_TIER } from './config.js';

/*
 * Rolling FPS meter and quality-tier controller.
 *
 * Replaces an adaptive-quality block that never actually ran: it compared
 * performance.now() against a timestamp reassigned earlier in the same frame,
 * so it measured one frame's work rather than sixty frames and computed a
 * framerate in the tens of thousands. The dead branch would have permanently
 * deleted fish with no path back, and leaked a material per removal.
 *
 * This one scales pixel ratio and post-processing instead. The flock is always
 * 8192 — that is the point of the thing.
 */
export function createQuality(startTier, onApply) {
    let tier = Math.min(startTier, MAX_TIER);
    let windowStart = performance.now();
    let frames = 0;
    let fps = 60;

    // Discard the first windows: they include shader compilation, which blocks
    // for 200ms+ on some drivers and would instantly demote a capable machine.
    let warmup = 2;

    let bad = 0;
    let good = 0;
    let climbed = false;

    function reset() {
        windowStart = performance.now();
        frames = 0;
        bad = 0;
        good = 0;
        warmup = Math.max(warmup, 1);
    }

    function sample(now) {
        frames++;

        const elapsed = now - windowStart;
        if (elapsed < 1000) return;

        fps = frames * 1000 / elapsed;
        frames = 0;
        windowStart = now;

        if (warmup > 0) { warmup--; return; }

        if (fps < 45) { bad++; good = 0; }
        else if (fps > 57) { good++; bad = 0; }
        else { bad = 0; good = 0; }

        if (bad >= 2 && tier > 0) {
            tier--;
            bad = 0;
            onApply(tier);
        } else if (good >= 6 && tier < MAX_TIER && !climbed) {
            // Climb at most one step, ever. Anything more oscillates: the tier
            // that was too slow becomes fast enough once demoted, and the
            // controller ping-pongs visibly.
            tier++;
            climbed = true;
            good = 0;
            onApply(tier);
        }
    }

    return {
        sample,
        reset,
        get tier() { return tier; },
        get fps() { return fps; }
    };
}
