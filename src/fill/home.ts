import type { Language } from '@/i18n/address'
import type { HeroBlock, Page } from '@/payload-types'

import { read, wordsOf } from './words'

// The drawings of the three badges, in their order.
const icons = ['phone', 'android', 'star'] as const

// The first page, out of its template of today and the words of a language.
export function homePage(language: Language) {
  const say = wordsOf(language)
  const said = (html: string) => html.replace(/\{\{([a-z.]+)\}\}/g, (_, key) => say(key))
  const html = read('today/index.html')
  const part = (pattern: RegExp) => {
    const [, found] = html.match(pattern) ?? []
    if (!found) throw new Error(`today/index.html has no ${pattern}`)
    return found
  }
  const hero: HeroBlock = {
    blockType: 'hero',
    heading: part(/<h1.*?>(.+?)<\/h1>/).replace(/<.+?>/g, ''),
    lines: [...part(/<div class="words">(.+?)<\/div>/s).matchAll(/<p>(.+?)<\/p>/g)].map(
      ([, text]) => ({ text: said(text) }),
    ),
    links: [...html.matchAll(/<a class="badge" href="(.+?)">.+?<b>(.+?)<\/b><i>(.+?)<\/i>/gs)].map(
      ([, to, label, note], at) => ({
        label: said(label),
        note: said(note),
        // A page of this site is written without its language.
        url: to.replace('{{root}}', ''),
        icon: icons[at],
      }),
    ),
    scene: 'planet',
  }
  const thing = JSON.parse(part(/<script type="application\/ld\+json">(.+?)<\/script>/s))
  const structured: Page['structured'] = {
    kind: 'game',
    name: thing.name,
    about: said(thing.description),
    genre: said(thing.genre),
    runs: thing['@type'][1],
    category: thing.applicationCategory,
    systems: thing.operatingSystem.split(', '),
    platforms: thing.gamePlatform,
    playMode: [thing.playMode],
    price: thing.offers.price,
    currency: thing.offers.priceCurrency,
    author: { kind: thing.author['@type'], name: thing.author.name, url: thing.author.url },
  }
  return {
    title: thing.name as string,
    searchTitle: say('home.title'),
    description: say('home.description'),
    sections: [hero],
    structured,
  }
}
