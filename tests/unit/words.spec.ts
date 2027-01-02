import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

import { textPage } from '@/fill/text'
import { linesOf } from '@/fill/words'
import { type Language, languages, tagOf } from '@/i18n/address'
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

// What the small or the big letters of a language cannot write of a text.
const missing = (face: 'krateron' | 'krateron-big', language: Language, texts: string[]) => {
  const drawn = new Set(`${fonts[face]}${fonts[`${face}-${tagOf(language)}`] ?? ''}`)
  const signs = [...new Set(texts.join(''))].filter((sign) => !/[\n\u00ad\u200b]/.test(sign))
  return signs.filter((sign) => !drawn.has(sign)).join('')
}

type Part = { children: { text: string }[]; type: string }

// Every heading of the pages that `words` fills, and of the questionnaire.
const headingsOf = (language: Language): string[] => [
  survey[language].title.replaceAll('~', '\u00ad'),
  ...(['privacy', 'imprint', 'support'] as const).flatMap((name) => {
    const { sections, title } = textPage(name, language)
    const within = sections.flatMap(({ body, heading }) => [
      heading ?? '',
      ...(body.root.children as unknown as Part[])
        .filter(({ type }) => type === 'heading')
        .map(({ children }) => children[0].text),
    ])
    return [title, ...within]
  }),
]

describe.each(languages)('the words in %s', (language) => {
  const lines = linesOf(language)

  it('have the same names as in English, with the same places', () => {
    const open = (text: string) => (text.match(/\{[a-z]+\}/g) ?? []).sort()
    const english = linesOf('en')
    expect([...lines.keys()]).toEqual([...english.keys()])
    for (const [name, text] of lines) expect(open(text), name).toEqual(open(english.get(name)!))
  })

  it('have a drawing for each character', () => {
    const plain = [...lines.values()].map((text) => text.replace(/\]\([^)]+\)|\{[a-z]+\}|~/g, ''))
    const texts = [...plain, ...textsOf(survey[language]), ...textsOf(code[language])]
    expect(missing('krateron', language, texts)).toBe('')
    const large = [...headingsOf(language), lines.get('home.line')!]
    expect(missing('krateron-big', language, large)).toBe('')
  })

  it('have no word in a heading that is wider than a phone', () => {
    const pieces = headingsOf(language).flatMap((heading) => heading.split(/[ \u00ad]/))
    // Japanese and Chinese break anywhere; for the others a ~ says where.
    const wide = pieces.filter((piece) => piece.length > 14 && !/[\u2e80-\uffff]/.test(piece))
    expect(wide).toEqual([])
  })
})
