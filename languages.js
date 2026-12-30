// The languages of the site, those of the game: their files in `words`. Each one has its own address, in small letters:
// /en/, /de/privacy. An address without a language only chooses one. `written` is the tag of BCP 47 where it says more than
// the name, `locale` is for shared links.
const ALL = {
  en: { locale: 'en_US' },
  de: { locale: 'de_DE' },
  fr: { locale: 'fr_FR' },
  es: { locale: 'es_ES' },
  pt: { locale: 'pt_BR', written: 'pt-BR' },
  it: { locale: 'it_IT' },
  pl: { locale: 'pl_PL' },
  tr: { locale: 'tr_TR' },
  id: { locale: 'id_ID' },
  uk: { locale: 'uk_UA' },
  ru: { locale: 'ru_RU' },
  ja: { locale: 'ja_JP' },
  ko: { locale: 'ko_KR' },
  'zh-Hans': { locale: 'zh_CN' },
  'zh-Hant': { locale: 'zh_TW' },
};
export const LANGUAGES = Object.keys(ALL), ENGLISH = LANGUAGES[0];
export const PAGES = ['/', '/privacy', '/imprint', '/support'];
export const root = (language) => `/${language.toLowerCase()}`;
export const locale = (language) => ALL[language].locale;
export const written = (language) => ALL[language].written ?? language;

/** The first language a browser asks for that the site has, else English. `header`: its Accept-Language, RFC 9110. */
export function chosen(header) {
  const asked = (header ?? '').toLowerCase().split(',').map((part) => part.trim().split(/\s*;\s*q=/));
  const best = asked.map(([tag, weight = 1]) => ({ tag, weight: Number(weight) })).filter(({ weight }) => weight > 0);
  for (const { tag } of best.sort((a, b) => b.weight - a.weight)) {
    const [name] = tag.split('-');
    const own = name !== 'zh' ? name : /hant|tw|hk|mo/.test(tag) ? 'zh-Hant' : 'zh-Hans';
    if (LANGUAGES.includes(own)) return own;
  }
  return ENGLISH;
}
