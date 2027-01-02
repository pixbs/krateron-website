import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

import { languages, tagOf } from '@/i18n/address'
import { code } from '@/i18n/words'

// What each font can write, by letters/font.py.
const fonts = Object.fromEntries(
  readFileSync('letters/can.txt', 'utf8')
    .trimEnd()
    .split('\n')
    .map((line) => [line.slice(0, line.indexOf(' ')), line.slice(line.indexOf(' ') + 1)]),
)
const survey = JSON.parse(readFileSync('words/survey.json', 'utf8'))

const textsOf = (value: unknown): string[] =>
  typeof value === 'string' ? [value] : value ? Object.values(value).flatMap(textsOf) : []

describe('each character of the questionnaire and of the interface has a drawing', () => {
  it.each(languages)('%s', (language) => {
    const drawn = new Set(`${fonts.krateron}${fonts[`krateron-${tagOf(language)}`] ?? ''}`)
    const texts = [...textsOf(survey[language]), ...textsOf(code[language])].join('')
    const missing = [...new Set(texts)].filter((sign) => !/[\n\u00ad\u200b]/.test(sign))
    expect(missing.filter((sign) => !drawn.has(sign)).join('')).toBe('')
  })
})
