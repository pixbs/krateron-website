// The few answers that are no files.
import { chosen, ENGLISH, root } from './languages.js';

export default {
  fetch(request, env) {
    const url = new URL(request.url), { pathname, search, origin } = url;
    const to = (status, location, more) => new Response(null, { status, headers: { location: location + search, ...more } });

    // krateron.com opens in the language of the browser. Who comes from another page of the site has picked English.
    if (pathname === '/' && !request.headers.get('referer')?.startsWith(origin)) {
      const language = chosen(request.headers.get('accept-language'));
      if (language !== ENGLISH) return to(302, `${root(language)}/`, { 'cache-control': 'no-store', vary: 'accept-language, referer' });
    }

    // /play is the web game, a Worker of its own that its own repository deploys.
    if (pathname === '/play') return to(301, '/play/');
    if (!pathname.startsWith('/play/')) return env.ASSETS.fetch(request);
    url.pathname = pathname.slice('/play'.length);
    return env.GAME.fetch(new Request(url, request));
  },
};
