(() => {
    'use strict';
    const root = document.querySelector('.stats-page');
    const form = document.getElementById('stats-search');
    const input = document.getElementById('stats-name');
    const edition = document.getElementById('stats-edition');
    const message = document.getElementById('stats-message');
    const profile = document.getElementById('stats-profile');
    const stage = document.getElementById('stats-skin-stage');
    const skinStatus = document.getElementById('stats-skin-status');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let viewer, controller, revision = 0, animationFrame = 0;

    function parseName(raw, platform) {
        const name = raw.trim().replace(/^\./, '');
        const bedrock = raw.trim().startsWith('.') || platform === 'bedrock';
        if (!(bedrock ? /^[\p{L}\p{N}_ ]{1,16}$/u : /^[A-Za-z0-9_]{3,16}$/).test(name)) {
            throw new Error(bedrock ? 'Bitte einen Bedrock-Gamertag mit 1–16 Zeichen eingeben.' : 'Java-Namen bestehen aus 3–16 Buchstaben, Zahlen oder Unterstrichen.');
        }
        return {name, bedrock, route: (bedrock ? '.' : '') + name};
    }
    async function getJson(url, signal) {
        const response = await fetch(url, {signal, credentials: 'omit'});
        if (response.status === 404 || response.status === 400) throw new Error('Dieser Spieler wurde nicht gefunden. Bitte prüfe den Namen.');
        if (!response.ok) throw new Error('Der Profildienst ist gerade nicht erreichbar. Bitte versuche es später erneut.');
        return response.json();
    }
    async function resolveSkin(player, signal) {
        if (!player.bedrock) {
            const result = await getJson('https://playerdb.co/api/player/minecraft/' + encodeURIComponent(player.name), signal);
            const data = result.data?.player;
            if (!result.success || !data?.id) throw new Error('Dieser Java-Spieler wurde nicht gefunden.');
            return {name: data.username, url: 'https://mc-heads.net/skin/' + encodeURIComponent(data.id)};
        }
        const result = await getJson('https://api.geysermc.org/v2/xbox/xuid/' + encodeURIComponent(player.name), signal);
        if (!result.xuid || (typeof result.xuid === 'number' && !Number.isSafeInteger(result.xuid))) throw new Error('Dieser Bedrock-Spieler konnte nicht aufgelöst werden.');
        const skin = await getJson('https://api.geysermc.org/v2/skin/' + encodeURIComponent(String(result.xuid)), signal);
        if (!skin.texture_id || !/^[a-f0-9]+$/i.test(skin.texture_id)) throw new Error('Für diesen Bedrock-Spieler ist noch kein kompatibler Skin verfügbar.');
        return {name: player.name, url: 'https://mc-heads.net/skin/' + skin.texture_id};
    }
    function dispose() {
        controller?.abort();
        cancelAnimationFrame(animationFrame);
        viewer?.dispose();
        viewer = null;
        stage.classList.remove('is-ready');
    }
    const resize = new ResizeObserver(() => {
        if (viewer) { viewer.width = stage.clientWidth; viewer.height = stage.clientHeight; }
    });
    resize.observe(stage);

    async function showPlayer(player) {
        const request = ++revision;
        dispose();
        controller = new AbortController();
        const signal = controller.signal;
        const timeout = setTimeout(() => controller?.signal === signal && controller.abort(), 18000);
        root.classList.add('is-profile');
        window.scrollTo({top: 0, behavior: 'instant'});
        profile.hidden = false;
        profile.classList.remove('is-entering');
        // Restart the short reveal when switching between players.
        void profile.offsetWidth;
        profile.classList.add('is-entering');
        input.value = player.name;
        edition.value = player.bedrock ? 'bedrock' : 'java';
        message.textContent = '';
        document.getElementById('stats-player-name').textContent = player.name;
        document.getElementById('stats-player-edition').textContent = (player.bedrock ? 'Bedrock' : 'Java') + ' Edition';
        document.title = player.name + ' · Statistiken – MPSQ';
        skinStatus.textContent = 'Skin wird geladen …';
        stage.setAttribute('aria-busy', 'true');
        let currentViewer;
        try {
            const skin = await resolveSkin(player, signal);
            if (request !== revision) return;
            if (!window.skinview3d) throw new Error('Die 3D-Ansicht konnte nicht geladen werden.');
            document.getElementById('stats-player-name').textContent = skin.name;
            currentViewer = new skinview3d.SkinViewer({canvas: document.getElementById('stats-skin'), width: stage.clientWidth, height: stage.clientHeight, zoom: .85, fov: 40});
            viewer = currentViewer;
            viewer.controls.enableZoom = false;
            viewer.controls.enablePan = false;
            viewer.controls.enableRotate = false;
            await Promise.race([viewer.loadSkin(skin.url), new Promise((_, reject) => {
                if (signal.aborted) return reject(new DOMException('Aborted', 'AbortError'));
                signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), {once: true});
            })]);
            if (request !== revision) return;
            viewer.playerObject.skin.setOuterLayerVisible(true);
            stage.classList.add('is-ready');
            const started = performance.now();
            const finishAngle = -.15;
            const rotate = now => {
                if (request !== revision || !viewer) return;
                const progress = reducedMotion.matches ? 1 : Math.min(1, (now - started) / 1000);
                viewer.playerObject.rotation.y = finishAngle + (1 - Math.pow(progress, .45)) * 1.9;
                if (progress < 1) animationFrame = requestAnimationFrame(rotate);
            };
            animationFrame = requestAnimationFrame(rotate);
        } catch (error) {
            if (request !== revision) return;
            currentViewer?.dispose();
            viewer = null;
            skinStatus.textContent = error.name === 'AbortError' ? 'Das Laden dauert zu lange. Bitte suche den Namen erneut.' : (error.message || 'Der Skin ist gerade nicht verfügbar.');
        } finally {
            clearTimeout(timeout);
            if (request === revision) stage.setAttribute('aria-busy', 'false');
        }
    }
    function showLanding() {
        ++revision;
        dispose();
        root.classList.remove('is-profile');
        profile.hidden = true;
        message.textContent = '';
        document.title = 'Statistiken – MPSQ';
    }
    function readRoute() {
        const path = location.pathname.match(/^\/stats\/([^/]+)\/?$/);
        const query = new URLSearchParams(location.search).get('player');
        try {
            const raw = path ? decodeURIComponent(path[1]) : query;
            if (!raw) return showLanding();
            const player = parseName(raw, raw.startsWith('.') ? 'bedrock' : 'java');
            if (query) history.replaceState(null, '', '/stats/' + encodeURIComponent(player.route));
            showPlayer(player);
        } catch (error) { showLanding(); message.textContent = error.message; }
    }
    form.addEventListener('submit', event => {
        event.preventDefault();
        try {
            const player = parseName(input.value, edition.value);
            history.pushState(null, '', '/stats/' + encodeURIComponent(player.route));
            showPlayer(player);
        } catch (error) { message.textContent = error.message; input.focus(); }
    });
    addEventListener('popstate', readRoute);
    addEventListener('pagehide', dispose);
    addEventListener('pageshow', event => { if (event.persisted) readRoute(); });
    document.addEventListener('visibilitychange', () => { if (viewer) viewer.renderPaused = document.hidden; });
    readRoute();
})();
