(() => {
    'use strict';
    const pages = new Set(['index','ueber-uns','event','stats','team','mod','bewerben','mixelpixel','sozial-media','accessories','admin','audio','editing','mpsq-player','redeem','team-wiki']);
    function clean(path) {
        const match = path.match(/^\/([a-z-]+)(?:\.html|\/(?:index\.html)?)?$/);
        if (!match || !pages.has(match[1])) return path;
        return match[1] === 'index' ? '/' : '/' + match[1];
    }
    const path = clean(location.pathname);
    if (path !== location.pathname) history.replaceState(history.state, '', path + location.search + location.hash);
    function updateLinks() {
        document.querySelectorAll('a[href]').forEach(link => {
            const url = new URL(link.getAttribute('href'), document.baseURI);
            if (url.origin !== location.origin) return;
            const next = clean(url.pathname);
            if (next !== url.pathname) link.setAttribute('href', next + url.search + url.hash);
        });
    }
    document.addEventListener('DOMContentLoaded', () => {
        updateLinks();
        new MutationObserver(updateLinks).observe(document.body, {subtree:true, childList:true, attributes:true, attributeFilter:['href']});
    });
})();
