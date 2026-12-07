(() => {
    'use strict';
    const root = document.querySelector('.stats-page');
    const form = document.getElementById('stats-search');
    const input = document.getElementById('stats-name');
    const message = document.getElementById('stats-message');
    const profile = document.getElementById('stats-profile');
    const stage = document.getElementById('stats-skin-stage');
    const skinStatus = document.getElementById('stats-skin-status');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let viewer, controller, revision = 0, animationFrame = 0;

    const {parseName, resolveSkin, rankFor} = window.MPSQStatsPlayer;
    function dispose() {
        controller?.abort();
        form.classList.remove('is-relocating');
        form.inert = false;
        cancelAnimationFrame(animationFrame);
        viewer?.dispose();
        viewer = null;
        stage.classList.remove('is-ready');
    }
    const resize = new ResizeObserver(() => {
        if (viewer) { viewer.width = stage.clientWidth; viewer.height = stage.clientHeight; }
    });
    resize.observe(stage);

    async function relocateSearch(signal) {
        if (root.classList.contains('is-profile')) return;
        const restoreFocus = form.contains(document.activeElement);
        form.classList.add('is-relocating');
        form.inert = true;
        if (!reducedMotion.matches) await new Promise(resolve => {
            const finish = () => {
                clearTimeout(timer);
                signal.removeEventListener('abort', finish);
                resolve();
            };
            const timer = setTimeout(finish, 240);
            signal.addEventListener('abort', finish, {once: true});
        });
        if (signal.aborted) return;
        // Change position only at zero opacity; never animate layout coordinates.
        root.classList.add('is-profile');
        profile.hidden = false;
        void form.offsetWidth;
        form.classList.remove('is-relocating');
        form.inert = false;
        if (restoreFocus) input.focus({preventScroll: true});
    }

    async function showPlayer(player) {
        const request = ++revision;
        dispose();
        controller = new AbortController();
        const signal = controller.signal;
        const timeout = setTimeout(() => controller?.signal === signal && controller.abort(), 18000);
        window.scrollTo({top: 0, behavior: 'instant'});
        profile.hidden = !root.classList.contains('is-profile');
        profile.classList.remove('is-entering');
        // Wait for the skin so the character and panels enter together.
        profile.classList.add('is-awaiting-skin');
        input.value = player.name;
        message.textContent = '';
        document.getElementById('stats-player-name').textContent = player.name;
        const rank = document.getElementById('stats-rank');
        rank.textContent = '—';
        rank.setAttribute('aria-hidden', 'true');
        document.getElementById('stats-rank-note').textContent = 'Noch nicht verfügbar';
        document.title = player.name + ' · Statistiken – MPSQ';
        skinStatus.textContent = 'Skin wird geladen …';
        stage.setAttribute('aria-busy', 'true');
        let currentViewer;
        try {
            await relocateSearch(signal);
            if (request !== revision || signal.aborted) return;
            const skin = await resolveSkin(player, signal);
            if (request !== revision) return;
            const knownRank = rankFor(skin);
            if (knownRank) {
                rank.textContent = knownRank;
                rank.removeAttribute('aria-hidden');
                document.getElementById('stats-rank-note').textContent = 'Teamrang';
            }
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
            profile.classList.remove('is-awaiting-skin');
            void profile.offsetWidth;
            profile.classList.add('is-entering');
            stage.classList.add('is-ready');
            let elapsed = 0;
            let previous = performance.now();
            const animate = now => {
                if (request !== revision || !viewer) return;
                const delta = Math.min(.05, Math.max(0, (now - previous) / 1000));
                previous = now;
                if (!document.hidden) {
                    if (!reducedMotion.matches) elapsed += delta;
                    window.MPSQStatsMotion.pose(viewer.playerObject, elapsed, reducedMotion.matches);
                    viewer.zoom = window.MPSQStatsMotion.zoom(elapsed, reducedMotion.matches);
                }
                animationFrame = requestAnimationFrame(animate);
            };
            window.MPSQStatsMotion.pose(viewer.playerObject, 0, reducedMotion.matches);
            viewer.zoom = window.MPSQStatsMotion.zoom(0, reducedMotion.matches);
            animationFrame = requestAnimationFrame(animate);
        } catch (error) {
            if (request !== revision) return;
            currentViewer?.dispose();
            viewer = null;
            skinStatus.textContent = error.name === 'AbortError' ? 'Das Laden dauert zu lange. Bitte suche den Namen erneut.' : (error.message || 'Der Skin ist gerade nicht verfügbar.');
        } finally {
            clearTimeout(timeout);
            if (request === revision) {
                stage.setAttribute('aria-busy', 'false');
                // Keep statistics readable even if the external skin service fails.
                profile.classList.remove('is-awaiting-skin');
            }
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
            const player = parseName(raw);
            if (query || raw !== player.route) history.replaceState(null, '', '/stats/' + encodeURIComponent(player.route));
            showPlayer(player);
        } catch (error) { showLanding(); message.textContent = error.message; }
    }
    form.addEventListener('submit', event => {
        event.preventDefault();
        try {
            const player = parseName(input.value);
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
