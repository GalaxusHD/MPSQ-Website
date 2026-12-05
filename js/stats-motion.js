(function (scope) {
    'use strict';
    const smooth = value => { const t = Math.max(0, Math.min(1, value)); return t * t * (3 - 2 * t); };
    // Seconds of visible playback; deterministic joints also support reduced motion.
    function pose(player, seconds, reduced = false) {
        const skin = player.skin;
        player.position.set(0, 0, 0);
        player.rotation.set(0, -.15, 0);
        for (const part of ['head','body','rightArm','leftArm','rightLeg','leftLeg']) skin[part].rotation.set(0, 0, 0);
        if (reduced) return;

        // Like the reference: a three-quarter reveal, with the head leading the
        // body into a frontal pose. The arms settle without a walk or a wave.
        const duration = 2.1;
        if (seconds < duration) {
            const t = Math.max(0, seconds) / duration;
            const turn = smooth(t / .78);
            const headTurn = smooth(t / .58);
            const settle = Math.sin(Math.PI * t) * (1 - t);
            player.rotation.y = -.15 + (1 - turn) * 1.15;
            player.position.x = 1.8 * (1 - smooth(t));
            player.position.y = .3 * settle;
            skin.head.rotation.y = (turn - headTurn) * .55;
            skin.head.rotation.x = -.07 * settle;
            skin.body.rotation.z = .035 * settle;
            skin.rightArm.rotation.x = -.18 * settle;
            skin.leftArm.rotation.x = .18 * settle;
            skin.rightArm.rotation.z = -.065 * smooth(t);
            skin.leftArm.rotation.z = .065 * smooth(t);
            return;
        }
        const idle = seconds - duration;
        const breath = Math.sin(idle * 1.7);
        player.position.y = breath * .12;
        player.rotation.z = Math.sin(idle * .7) * .018;
        skin.head.rotation.y = Math.sin(idle * .65) * .15;
        skin.head.rotation.x = Math.sin(idle * 1.05) * .045;
        skin.rightArm.rotation.z = -.04 - (breath + 1) * .025;
        skin.leftArm.rotation.z = .04 + (breath + 1) * .025;
        skin.rightArm.rotation.x = Math.sin(idle * 1.2) * .055;
        skin.leftArm.rotation.x = -Math.sin(idle * 1.2) * .055;
    }
    if (typeof module !== 'undefined' && module.exports) module.exports = {pose};
    else scope.MPSQStatsMotion = {pose};
})(typeof window !== 'undefined' ? window : globalThis);
