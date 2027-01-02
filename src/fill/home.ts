import type { Language } from '@/i18n/address'
import type { HeroBlock, Page } from '@/payload-types'

import { wordsOf } from './words'

// The first page in a language.
export function homePage(language: Language) {
  const say = wordsOf(language)
  const hero: HeroBlock = {
    blockType: 'hero',
    heading: 'KRATERON',
    lines: [{ text: say('home.line') }, { text: say('home.short') }],
    links: [
      {
        label: 'iPhone, iPad',
        note: say('badge.test'),
        url: 'https://testflight.apple.com/join/TvVjX3HH',
        icon: 'phone',
      },
      // Google lets in only who is on a list, so this one tells how to get on it.
      { label: 'Android', note: say('badge.test'), url: '/support#android', icon: 'android' },
      { label: 'Web', note: say('badge.web'), url: '/play/', icon: 'star' },
    ],
    scene: 'planet',
  }
  const structured: Page['structured'] = {
    kind: 'game',
    name: 'Krateron',
    about: say('home.about'),
    genre: say('home.genre'),
    runs: 'MobileApplication',
    category: 'GameApplication',
    systems: ['iOS', 'iPadOS', 'Android', 'web browser'],
    platforms: ['iPhone', 'iPad', 'Android', 'Web'],
    playMode: ['SinglePlayer'],
    price: 0,
    currency: 'EUR',
    author: { kind: 'Person', name: 'Dimm Kyselov', url: 'https://dimm.co' },
  }
  return {
    title: 'Krateron',
    searchTitle: say('home.title'),
    description: say('home.description'),
    sections: [hero],
    structured,
  }
}
