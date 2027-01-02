import { readFileSync } from 'node:fs'

import { hrefLangOf, type Language, tagOf } from '@/i18n/address'

export const read = (path: string) =>
  readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8')

// Where a long word may break: with a hyphen, but in the scripts without blanks with none.
export const breaks = (language: Language) => (/^(ja|zh)/.test(language) ? '\u200b' : '\u00ad')

// The words of a language: a name, a colon, a blank, the text.
export function wordsOf(language: Language): (name: string) => string {
  const file = `words/${hrefLangOf(language)}.txt`
  const words = new Map(
    read(file)
      .split(/\r?\n/)
      .filter((line) => line && !line.startsWith('#'))
      .map((line) => {
        const [, name, text] = line.match(/^([a-z.]+): (.+)$/) ?? []
        if (!name) throw new Error(`${file}: ${line}`)
        return [name, text.replaceAll('~', breaks(language))]
      }),
  )
  return (name) => {
    const text = words.get(name)
    if (!text) throw new Error(`${file} has no ${name}`)
    return text
  }
}

// Apple's names for some languages.
const apple: Partial<Record<Language, string>> = { 'zh-hans': 'zh-cn', 'zh-hant': 'zh-tw' }

// What the words leave open in curly brackets, as scripts/build.mjs puts it in.
export function placesOf(language: Language): Record<string, string> {
  const own = apple[language] ?? tagOf(language).toLowerCase()
  return {
    // The repository is public, so the postal address comes from outside.
    address: process.env.ADDRESS || '(address)',
    mail: 'mailto:hey@pixbs.com',
    authority: 'mailto:mailbox@datenschutz-berlin.de',
    issues: 'https://github.com/pixbs/krateron-strategy/issues',
    android: 'https://play.google.com/apps/testing/co.dimm.krateron',
    apple: `https://www.apple.com/legal/privacy/data/${own}/app-store/`,
    center: `https://www.apple.com/legal/privacy/data/${own}/game-center/`,
    policy: 'https://www.apple.com/legal/privacy/',
    delete: `https://support.google.com/googleplay/answer/9130646?hl=${tagOf(language)}`,
    google: `https://policies.google.com/privacy?hl=${tagOf(language)}`,
    cloudflare: 'https://www.cloudflare.com/privacypolicy/',
    licence: 'https://github.com/pixbs/krateron-website/blob/main/LICENSE-LETTERS',
    github:
      'https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement',
  }
}
