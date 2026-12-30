// The few answers that are no files.
import { chosen, PAGES, root } from './languages.js';

export default {
  fetch(request, env) {
    const url = new URL(request.url), { pathname, search } = url;
    const to = (status, location, more) => new Response(null, { status, headers: { location: location + search, ...more } });

    // An address without a language leads to the one the browser asks for first. Nothing is kept, so no cookie is needed.
    if (PAGES.includes(pathname)) {
      const language = chosen(request.headers.get('accept-language'));
      return to(302, root(language) + pathname, { vary: 'accept-language', 'cache-control': 'no-store' });
    }

    // /play is the web game, a Worker of its own that its own repository deploys.
    if (pathname === '/play') return to(301, '/play/');
    if (!pathname.startsWith('/play/')) return env.ASSETS.fetch(request);
    url.pathname = pathname.slice('/play'.length);
    return env.GAME.fetch(new Request(url, request));
  },
};
