// GitHub Pages fallback: hand the route to the real page, which restores the clean URL.
(() => {
    const match = location.pathname.match(/^\/stats\/([^/]+)\/?$/);
    if (match) {
        try { location.replace('/stats?player=' + encodeURIComponent(decodeURIComponent(match[1]))); }
        catch (_) { /* Malformed URLs retain the normal 404 page. */ }
    }
})();
