// Hands krateron.com/play to the web game, a Worker of its own that its own repository deploys. All else is files.
export default {
  fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/play') return new Response(null, { status: 301, headers: { location: `/play/${url.search}` } });
    if (!url.pathname.startsWith('/play/')) return env.ASSETS.fetch(request);
    url.pathname = url.pathname.slice('/play'.length);
    return env.GAME.fetch(new Request(url, request));
  },
};
