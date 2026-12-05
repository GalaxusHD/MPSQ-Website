(function (scope) {
    'use strict';
    const smooth = value => { const t = Math.max(0, Math.min(1, value)); return t * t * (3 - 2 * t); };
    // Seconds of visible playback; all joints are reset for deterministic poses.
    function pose(player, seconds, reduced = false) {
        const skin = player.skin;
        player.position.set(0, 0, 0);
        player.rotation.set(0, -.15, 0);
        for (const part of ['head','body','rightArm','leftArm','rightLeg','leftLeg']) skin[part].rotation.set(0, 0, 0);
        if (reduced) return;
        if (seconds < 1.25) {
            const t = seconds / 1.25;
            const settle = 1 - smooth(t);
            const step = Math.sin(t * Math.PI * 4) * .65 * (1 - t);
            player.position.x = -4 * settle;
            player.position.y = Math.abs(Math.sin(t * Math.PI * 4)) * .7 * (1 - t);
            player.rotation.y = -.15 + settle * .7;
            skin.rightLeg.rotation.x = step;
            skin.leftLeg.rotation.x = -step;
            skin.rightArm.rotation.x = -step;
            skin.leftArm.rotation.x = step;
            skin.head.rotation.y = -settle * .25;
            return;
        }
        const idle = seconds - 1.25;
        const breath = Math.sin(idle * 1.7);
        player.position.y = breath * .12;
        player.rotation.z = Math.sin(idle * .7) * .018;
        skin.head.rotation.y = Math.sin(idle * .65) * .15;
        skin.head.rotation.x = Math.sin(idle * 1.05) * .045;
        skin.rightArm.rotation.z = -.04 - (breath + 1) * .025;
        skin.leftArm.rotation.z = .04 + (breath + 1) * .025;
        skin.rightArm.rotation.x = Math.sin(idle * 1.2) * .055;
        skin.leftArm.rotation.x = -Math.sin(idle * 1.2) * .055;
        // First greeting, then an occasional wave in a 12-second idle loop.
        const waveTime = idle < 2.4 ? idle : (idle - 2.4) % 12 - 8;
        if (waveTime >= 0 && waveTime < 2.4) {
            const lift = smooth(waveTime / .45) * (1 - smooth((waveTime - 1.8) / .6));
            skin.rightArm.rotation.z -= lift * (2.15 + Math.sin(waveTime * 14) * .22);
            skin.rightArm.rotation.x = -lift * .25;
            skin.head.rotation.z = -lift * .08;
        }
    }
    if (typeof module !== 'undefined' && module.exports) module.exports = {pose};
    else scope.MPSQStatsMotion = {pose};
})(typeof window !== 'undefined' ? window : globalThis);
