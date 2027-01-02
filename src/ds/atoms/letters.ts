import { preload } from 'react-dom'

import { type Language, tagOf } from '@/i18n/address'

// The languages whose signs have files of their own, beside the Latin letters that every page needs.
const own: Language[] = ['ja', 'ko', 'zh-hans', 'zh-hant']

// The browser learns of the letters of a page before it has read its style, and of no others.
export function loadLetters(language: Language) {
  const ends = own.includes(language) ? ['', `-${tagOf(language)}`] : ['']
  for (const end of ends)
    for (const face of ['krateron-big', 'krateron'])
      preload(`/assets/${face}${end}.woff2`, {
        as: 'font',
        crossOrigin: 'anonymous',
        type: 'font/woff2',
      })
}
