import type { Language } from '@/i18n/address'
import type { HeroBlock } from '@/payload-types'

import { read, wordsOf } from './words'

// The first page, out of its template of today and the words of a language.
export function homePage(language: Language) {
  const say = wordsOf(language)
  const said = (html: string) => html.replace(/\{\{([a-z.]+)\}\}/g, (_, key) => say(key))
  const html = read('today/index.html')
  const [, name, letters] = html.match(/<h1 aria-label="(.+?)".*?>(.+?)<\/h1>/) ?? []
  const [, lines] = html.match(/<div class="words">(.+?)<\/div>/s) ?? []
  const hero: HeroBlock = {
    blockType: 'hero',
    heading: letters.replace(/<.+?>/g, ''),
    lines: [...lines.matchAll(/<p>(.+?)<\/p>/g)].map(([, text]) => ({ text: said(text) })),
    links: [...html.matchAll(/<a class="badge" href="(.+?)">.+?<b>(.+?)<\/b><i>(.+?)<\/i>/gs)].map(
      ([, to, label, note]) => ({
        label: said(label),
        note: said(note),
        // A page of this site is written without its language.
        url: to.replace('{{root}}', ''),
      }),
    ),
  }
  return {
    title: name,
    searchTitle: say('home.title'),
    description: say('home.description'),
    sections: [hero],
  }
}
