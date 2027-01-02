import { type NextRequest, NextResponse } from 'next/server'

import { chosen, fromAddress } from './i18n/address'

// Every address names its language. One without leads to the language the browser asks for; nothing is kept, so no
// cookie is needed. The first page ends in a slash, every other one does not.
export function proxy(request: NextRequest) {
  const { pathname, search } = new URL(request.url)
  // A file's address has a dot, and stands outside the languages.
  if (pathname.includes('.') || pathname === '/play/') return NextResponse.next()

  const to = (path: string, status: number, headers?: HeadersInit) =>
    NextResponse.redirect(new URL(path + search, request.url), { headers, status })
  if (pathname === '/play') return to('/play/', 301)
  const { language, path } = fromAddress(pathname)
  if (!language)
    return to(`/${chosen(request.headers.get('accept-language'))}${path}`, 302, {
      'Cache-Control': 'no-store',
      Vary: 'Accept-Language',
    })
  if (path === '/') {
    if (!pathname.endsWith('/')) return to(`/${language}/`, 308)
  } else if (path.endsWith('/')) return to(pathname.replace(/\/+$/, ''), 308)
  return NextResponse.next()
}

export const config = {
  // Payload's routes, the framework's files, the game and what forms post to pass untouched.
  matcher: ['/((?!(?:api|admin|_next|answers|assets|files|play|send)(?:/|$)).*)', '/play'],
}
