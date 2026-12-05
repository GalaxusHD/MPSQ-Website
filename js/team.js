// Initial team cards and their local images are already in the HTML.
// Refresh public records without replacing loaded images with placeholders.
(() => {
    const ranks = ['Frontman', 'Quadrat', 'Dreieck', 'Kreis'];
    const snapshot = window.MPSQ_MEDIA?.team || [];
    const content = document.getElementById('team-content');
    const status = document.getElementById('team-status');
    const imageUrl = member => {
        const local = snapshot.find(item => item.id === member.id);
        if (local && [local.source_image_url, local.image_url].includes(member.image_url)) return local.image_url;
        try {
            const url = new URL(member.image_url, location.href);
            if (member.image_url && ['http:', 'https:'].includes(url.protocol)) return url.href;
        } catch { /* Missing or invalid image: use the local logo. */ }
        return 'assets/images/mpsq-logo.png';
    };
    const sorted = members => [...members].sort((a, b) => {
        const index = rank => ranks.includes(rank) ? ranks.indexOf(rank) : ranks.length;
        return index(a.rank) - index(b.rank) || String(a.name || '').localeCompare(String(b.name || ''), 'de', { sensitivity: 'base' });
    });
    const signature = members => JSON.stringify(sorted(members).map(m => [m.id, m.rank, m.name, m.subrank || '', imageUrl(m)]));

    function separators() {
        content.querySelectorAll('.rank-members-row').forEach(row => {
            row.querySelectorAll('.team-member-separator').forEach(el => el.remove());
            const cards = [...row.querySelectorAll('.team-member-card')];
            const tops = cards.map(card => card.offsetTop);
            cards.forEach((card, i) => {
                if (!i || tops[i] !== tops[i - 1]) return;
                const separator = document.createElement('span');
                separator.className = 'team-member-separator';
                separator.setAttribute('aria-hidden', 'true');
                row.insertBefore(separator, card);
            });
        });
    }
    let resizeTimer;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(separators, 100);
    });
    window.addEventListener('load', separators, { once: true });

    function readyImage(img) {
        return new Promise(resolve => {
            const timer = setTimeout(resolve, 8000);
            const done = () => { clearTimeout(timer); resolve(); };
            img.onload = done;
            img.onerror = () => {
                img.onerror = null;
                img.src = 'assets/images/mpsq-logo.png';
                done();
            };
            if (img.complete && img.naturalWidth) done();
        });
    }

    async function refresh() {
        try {
            const res = await fetch(`${window.API_BASE_URL}/api/team-members`, { signal: AbortSignal.timeout(8000) });
            if (!res.ok) throw new Error(`Team: HTTP ${res.status}`);
            const out = await res.json();
            const rows = Array.isArray(out) ? out : out.data;
            if (!Array.isArray(rows)) throw new Error('Invalid team response');
            const members = sorted(rows.filter(m => m && typeof m.name === 'string'));
            // Same data: keep the original DOM and its already loaded pictures.
            if (signature(members) === signature(snapshot)) return;
            const fragment = document.createDocumentFragment();
            const pictures = [];
            const groups = [...new Set(members.map(m => m.rank || 'Team'))];
            groups.forEach(rank => {
                const section = document.createElement('div');
                section.className = 'rank-section';
                const heading = document.createElement('div');
                heading.className = 'rank-heading';
                const label = document.createElement('span');
                label.className = 'rank-heading-label';
                label.textContent = rank;
                const line = document.createElement('span');
                line.className = 'rank-heading-line';
                heading.append(label, line);
                const row = document.createElement('div');
                row.className = 'rank-members-row';
                members.filter(m => (m.rank || 'Team') === rank).forEach(m => {
                    const card = document.createElement('a');
                    card.className = 'team-member-card';
                    card.href = `https://www.mixelpixel.net/stats/${encodeURIComponent(m.name)}`;
                    card.target = '_blank';
                    card.rel = 'noopener noreferrer';
                    card.title = m.name;
                    const img = document.createElement('img');
                    img.className = 'team-member-img';
                    img.alt = m.name;
                    img.loading = 'eager';
                    img.src = imageUrl(m);
                    pictures.push(readyImage(img));
                    const name = document.createElement('span');
                    name.className = 'team-member-name';
                    name.textContent = m.name;
                    card.append(img, name);
                    if (m.subrank) {
                        const subrank = document.createElement('span');
                        subrank.className = 'team-member-subrank';
                        subrank.textContent = m.subrank;
                        card.append(subrank);
                    }
                    row.append(card);
                });
                section.append(heading, row);
                fragment.append(section);
            });
            await Promise.all(pictures);
            content.replaceChildren(fragment);
            status.hidden = members.length !== 0;
            status.textContent = members.length ? '' : 'Noch keine Teammitglieder vorhanden.';
            separators();
        } catch (error) {
            // Keep the locally bundled team available even if the API is offline.
            console.warn('Aktuelle Teamdaten nicht erreichbar; lokaler Stand bleibt sichtbar.', error);
        }
    }
    refresh();
})();
