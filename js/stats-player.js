(function (scope) {
    'use strict';
    function parseName(raw) {
        const name = raw.trim().replace(/^\./, '').trim();
        if (!/^[\p{L}\p{N}_ ]{1,16}$/u.test(name)) {
            throw new Error('Bitte einen Minecraft-Spielernamen mit 1–16 Zeichen eingeben.');
        }
        return {name, route: name};
    }
    async function resolveSkin(player, signal, request = fetch) {
        async function json(url) {
            const response = await request(url, {signal, credentials: 'omit'});
            if (response.status === 404 || response.status === 400) return null;
            if (!response.ok) throw new Error('Der Profildienst ist gerade nicht erreichbar. Bitte versuche es später erneut.');
            return response.json();
        }
        // Only a confirmed missing Java account permits a Bedrock fallback.
        // A service failure must not accidentally pick another person's account.
        if (/^[A-Za-z0-9_]{3,16}$/.test(player.name)) {
            const result = await json('https://playerdb.co/api/player/minecraft/' + encodeURIComponent(player.name));
            const data = result?.data?.player;
            if (result?.success && data?.id) {
                return {name: data.username, kind: 'java', id: data.id, url: 'https://mc-heads.net/skin/' + encodeURIComponent(data.id)};
            }
            if (result && result.code !== 'minecraft.invalid_username') {
                throw new Error('Das Java-Profil konnte gerade nicht geprüft werden. Bitte versuche es später erneut.');
            }
        }
        const account = await json('https://api.geysermc.org/v2/xbox/xuid/' + encodeURIComponent(player.name));
        if (!account?.xuid) throw new Error('Dieser Spieler wurde weder als Java- noch als Bedrock-Spieler gefunden.');
        if (typeof account.xuid === 'number' && !Number.isSafeInteger(account.xuid)) throw new Error('Dieser Bedrock-Spieler konnte nicht eindeutig aufgelöst werden.');
        const skin = await json('https://api.geysermc.org/v2/skin/' + encodeURIComponent(String(account.xuid)));
        if (!skin?.texture_id || !/^[a-f0-9]+$/i.test(skin.texture_id)) throw new Error('Für diesen Bedrock-Spieler ist noch kein kompatibler Skin verfügbar.');
        return {name: player.name, kind: 'bedrock', id: String(account.xuid), url: 'https://mc-heads.net/skin/' + skin.texture_id};
    }
    function rankFor(player) {
        return player.kind === 'java' && player.name.toLowerCase() === 'mp_squidgame' ? 'Sr. Offizier' : null;
    }
    const api = {parseName, resolveSkin, rankFor};
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else scope.MPSQStatsPlayer = api;
})(typeof window !== 'undefined' ? window : globalThis);
