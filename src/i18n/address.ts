// The languages of the site, each with an address of its own in small letters: /en/, /de/privacy.
export const languages = [
  'en',
  'de',
  'fr',
  'es',
  'pt',
  'it',
  'pl',
  'tr',
  'id',
  'uk',
  'ru',
  'ja',
  'ko',
  'zh-hans',
  'zh-hant',
] as const

export type Language = (typeof languages)[number]

// Each language by its own name, the same in every language.
export const names: Record<Language, string> = {
  en: 'English',
  de: 'Deutsch',
  fr: 'Français',
  es: 'Español',
  pt: 'Português',
  it: 'Italiano',
  pl: 'Polski',
  tr: 'Türkçe',
  id: 'Bahasa Indonesia',
  uk: 'Українська',
  ru: 'Русский',
  ja: '日本語',
  ko: '한국어',
  'zh-hans': '简体中文',
  'zh-hant': '繁體中文',
}

// The tag of BCP 47 where it is not the address, as a page says its own language.
const written: Partial<Record<Language, string>> = {
  pt: 'pt-BR',
  'zh-hans': 'zh-Hans',
  'zh-hant': 'zh-Hant',
}
export const tagOf = (language: Language) => written[language] ?? language

// The tag a search engine reads for an address, which for Portuguese holds for every country.
export const hrefLangOf = (language: Language) => (language === 'pt' ? 'pt' : tagOf(language))

// What a shared link calls each language, which Open Graph asks with a country.
export const openGraphLocales: Record<Language, string> = {
  en: 'en_US',
  de: 'de_DE',
  fr: 'fr_FR',
  es: 'es_ES',
  pt: 'pt_BR',
  it: 'it_IT',
  pl: 'pl_PL',
  tr: 'tr_TR',
  id: 'id_ID',
  uk: 'uk_UA',
  ru: 'ru_RU',
  ja: 'ja_JP',
  ko: 'ko_KR',
  'zh-hans': 'zh_CN',
  'zh-hant': 'zh_TW',
}

// The slug of the first page.
export const HOME = 'home'

export const pathOf = (slug: string) => (slug === HOME ? '/' : `/${slug}`)

export const hasLanguage = (value: string): value is Language =>
  (languages as readonly string[]).includes(value)

// The language an address names, or null where it names none.
export function fromAddress(pathname: string): { language: Language | null; path: string } {
  const [, first = '', ...rest] = pathname.split('/')
  return hasLanguage(first)
    ? { language: first, path: `/${rest.join('/')}` }
    : { language: null, path: pathname }
}

export const toAddress = (language: Language, path: string) => `/${language}${path}`

// The first language a browser asks for that the site has, else English, from its Accept-Language, RFC 9110.
export function chosen(header: null | string): Language {
  const asked = (header ?? '')
    .toLowerCase()
    .split(',')
    .map((part) => part.trim().split(/\s*;\s*q=/))
    .map(([tag, weight = '1']) => ({ tag, weight: Number(weight) }))
    .filter(({ weight }) => weight > 0)
    .sort((a, b) => b.weight - a.weight)
  for (const { tag } of asked) {
    const [name] = tag.split('-')
    const own = name !== 'zh' ? name : /hant|tw|hk|mo/.test(tag) ? 'zh-hant' : 'zh-hans'
    if (hasLanguage(own)) return own
  }
  return languages[0]
}

// The first segments that belong to the app and not to a page, which no page may take as its slug and the proxy's
// matcher repeats, since Next.js reads it before any import.
export const system = ['api', 'admin', '_next', 'answers', 'assets', 'files', 'play', 'send']

// A link written in the admin stays in the language it is read in, unless it names a language, a file (a dot), the app or another host; a draft may have none yet.
export function toHref(language: Language, url: null | string | undefined): string {
  if (!url) return ''
  const [route] = url.split(/[?#]/)
  if (!url.startsWith('/') || url.startsWith('//') || route.includes('.')) return url
  const [, first] = route.split('/')
  return system.includes(first) || hasLanguage(first) ? url : toAddress(language, url)
}

// The address named in SITE_URL, which must be a bare http or https address so that no link comes out wrong.
function named(value: string): URL {
  try {
    const url = new URL(value)
    if (/^https?:$/.test(url.protocol) && url.pathname === '/' && !url.search && !url.hash)
      return url
  } catch {}
  throw new Error(`SITE_URL must be an address like https://example.com, not "${value}".`)
}

// Where the site answers: SITE_URL in production, else as Vercel names the deployment, so that a shared link and the sitemap are absolute.
export function origin(): URL {
  const production = process.env.VERCEL_ENV === 'production'
  if (production && process.env.SITE_URL) return named(process.env.SITE_URL)
  const host = production
    ? process.env.VERCEL_PROJECT_PRODUCTION_URL
    : process.env.VERCEL_BRANCH_URL || process.env.VERCEL_URL
  return new URL(host ? `https://${host}` : `http://localhost:${process.env.PORT || 3000}`)
}
