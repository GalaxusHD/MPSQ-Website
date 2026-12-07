(function (scope) {
    'use strict';
    const smooth = value => { const t = Math.max(0, Math.min(1, value)); return t * t * (3 - 2 * t); };
    const duration = 3.2;
    const blend = (from, to, t) => from + (to - from) * smooth(t);
    function zoom(seconds, reduced = false) {
        return reduced ? .85 : blend(1.08, .85, (seconds - .25) / (duration - .25));
    }
    // Seconds of visible playback; deterministic joints also support reduced motion.
    function pose(player, seconds, reduced = false) {
        const skin = player.skin;
        player.position.set(0, 0, 0);
        player.rotation.set(0, -.15, 0);
        for (const part of ['head','body','rightArm','leftArm','rightLeg','leftLeg']) skin[part].rotation.set(0, 0, 0);
        if (reduced) return;

        // The gaze finds the viewer first; shoulders and body follow later.
        // The camera pulls back to reveal the full figure and the statistics.
        if (seconds < duration) {
            const t = Math.max(0, seconds) / duration;
            const settle = Math.sin(Math.PI * t);
            player.rotation.y = blend(1.1, -.15, (t - .22) / .78);
            player.position.x = 2 * (1 - smooth(t));
            player.position.y = .35 * settle;
            skin.head.rotation.y = t < .3 ? blend(.2, -.78, t / .3) : blend(-.78, 0, (t - .3) / .7);
            skin.head.rotation.x = .12 * (1 - smooth(t / .45)) - .05 * settle;
            skin.body.rotation.z = -.04 * settle;
            skin.body.rotation.y = -.07 * settle;
            skin.rightArm.rotation.x = -.2 * settle;
            skin.leftArm.rotation.x = .14 * settle;
            skin.rightArm.rotation.z = -.065 * smooth(t);
            skin.leftArm.rotation.z = .065 * smooth(t);
            return;
        }
        const idle = seconds - duration;
        const breath = Math.sin(idle * 1.7);
        player.position.y = breath * .12;
        player.rotation.z = Math.sin(idle * .7) * .018;
        skin.head.rotation.y = Math.sin(idle * .65) * .24;
        skin.head.rotation.x = Math.sin(idle * 1.05) * .065;
        skin.rightArm.rotation.z = -.04 - (breath + 1) * .025;
        skin.leftArm.rotation.z = .04 + (breath + 1) * .025;
        skin.rightArm.rotation.x = Math.sin(idle * 1.2) * .055;
        skin.leftArm.rotation.x = -Math.sin(idle * 1.2) * .055;
    }
    if (typeof module !== 'undefined' && module.exports) module.exports = {pose, zoom, duration};
    else scope.MPSQStatsMotion = {pose, zoom, duration};
})(typeof window !== 'undefined' ? window : globalThis);
