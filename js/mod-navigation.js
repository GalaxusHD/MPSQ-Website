document.addEventListener('DOMContentLoaded', () => {
    const sections = [...document.querySelectorAll('[data-mod-section]')];
    const links = [...document.querySelectorAll('.mod-sidebar a[href^="#"]')];
    const showSection = () => {
        const requested = location.hash.slice(1) || 'mitspielen';
        const active = sections.find(section => section.id === requested) || sections[0];
        sections.forEach(section => { section.hidden = section !== active; });
        links.forEach(link => {
            if (link.hash === '#' + active.id) link.setAttribute('aria-current', 'page');
            else link.removeAttribute('aria-current');
        });
        document.title = active.querySelector('h1').textContent + ' – ' + (document.body.dataset.wikiName || 'MPSQ Mod');
    };
    window.addEventListener('hashchange', showSection);
    showSection();

    const downloads = document.getElementById('downloads');
    const status = document.getElementById('download-status');
    if (downloads && status) fetch(SUPABASE_URL + '/functions/v1/mpsq-api/assets')
        .then(async response => {
            if (!response.ok) throw new Error('Download request failed');
            return response.json();
        }).then(rows => {
            for (const row of rows) {
                let url;
                try { url = new URL(row.url); } catch { continue; }
                if (url.protocol !== 'https:') continue;
                const link = document.createElement('a');
                link.href = url.href;
                link.textContent = row.filename;
                link.className = 'btn btn-primary';
                downloads.append(link);
            }
            status.textContent = downloads.children.length
                ? 'Wähle eine veröffentlichte Version:'
                : 'Aktuell ist noch keine Download-Datei veröffentlicht.';
        }).catch(() => { status.textContent = 'Downloads sind vorübergehend nicht erreichbar.'; });

    document.getElementById('copy-server-ip')?.addEventListener('click', async () => {
        const input = document.getElementById('server-ip');
        const status = document.getElementById('copy-server-status');
        try {
            await navigator.clipboard.writeText(input.value);
            status.textContent = 'Serveradresse kopiert!';
        } catch {
            input.focus();
            input.select();
            status.textContent = 'Bitte kopiere die markierte Adresse.';
        }
    });

    document.getElementById('redeem-form')?.addEventListener('submit', async event => {
        event.preventDefault();
        const form = event.currentTarget;
        if (!form.reportValidity()) return;
        const button = form.querySelector('button');
        const output = document.getElementById('redeem-result');
        button.disabled = true;
        output.textContent = 'Code wird geprüft …';
        try {
            const response = await fetch(SUPABASE_URL + '/functions/v1/mpsq-api/public/redeem', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ player: form.elements.player.value.trim(), code: form.elements.code.value })
            });
            const data = await response.json();
            output.textContent = response.ok
                ? 'Freigeschaltet: ' + data.accessoryName
                : (data.error || 'Einlösen fehlgeschlagen.');
        } catch {
            output.textContent = 'Der Dienst ist derzeit nicht erreichbar.';
        } finally { button.disabled = false; }
    });
});
