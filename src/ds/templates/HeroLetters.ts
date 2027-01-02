import type { Language } from '@/i18n/address'

// A piece of a heading that stays on one line, and what stands between it and the next one: a blank, a soft hyphen, or
// a mere place to break.
export type Piece = { after: string; letters: string[] }

const BREAK = '\u200b'
// Scripts that are written without blanks, except Korean.
const UNSPACED = /[\u3040-\u30ff\u3400-\u9fff]/
const OPENS = /^[\p{Ps}\p{Pi}]+$/u

// Japanese and Chinese break between two words, and where the text names its places to break, only there.
function partsOf(word: string, language: Language) {
  if (word.includes(BREAK) || !UNSPACED.test(word)) return word.split(BREAK)
  const parts: string[] = []
  let open = false
  for (const { isWordLike, segment } of new Intl.Segmenter(language, {
    granularity: 'word',
  }).segment(word)) {
    const opens = OPENS.test(segment)
    if (parts.length && (open || (!isWordLike && !opens))) parts[parts.length - 1] += segment
    else parts.push(segment)
    open = opens
  }
  return parts
}

const lettersOf = (text: string, language: Language) =>
  Array.from(new Intl.Segmenter(language).segment(text), ({ segment }) => segment)

export const piecesOf = (text: string, language: Language): Piece[] =>
  text
    .trim()
    .split(/\s+/)
    .flatMap((word) => {
      const parts = partsOf(word, language).flatMap((part) => {
        const halves = part.split('\u00ad')
        return halves.map((half, at) => ({
          after: at < halves.length - 1 ? '\u00ad' : BREAK,
          letters: lettersOf(half, language),
        }))
      })
      return parts.map((part, at) => (at < parts.length - 1 ? part : { ...part, after: ' ' }))
    })
    .filter(({ letters }) => letters.length > 0)

// How many pixels of the large letters a capital takes, where it is not 14.
const widths = new Map(
  Object.entries({
    6: "!',.:;|¡‘’‚",
    10: '()/I[]{}І',
    12: '"-<=>JLЈГ“”„',
    16: '#&ЛЦ',
    18: '@MW«»ЂЋДМЪ–',
    20: 'ЫЮ',
    22: 'ÆŒЊЖФШ—…',
    24: 'ЉЩ',
  }).flatMap(([width, signs]) => [...signs].map((sign) => [sign, Number(width)] as const)),
)
const BLANK = 8
const HYPHEN = 12

const widthOf = (letter: string) =>
  [...letter.toUpperCase()].reduce((sum, sign) => {
    const plain = widths.get(sign) ?? widths.get(sign.normalize('NFD')[0])
    return sum + (sign === 'Ї' ? 14 : (plain ?? (sign > '\u2e80' ? 26 : 14)))
  }, 0)

// How high a line is: capitals take 18, those with a mark on top 22, the signs of Japanese, Korean and Chinese 24.
export function highOf(pieces: Piece[]) {
  const letters = pieces.flatMap((piece) => piece.letters)
  if (letters.some((letter) => letter > '\u2e80')) return 24
  return letters.some((letter) => /\p{M}/u.test(letter.normalize('NFD'))) ? 22 : 18
}

// Eight letters, without the gap after the last one. A shorter heading does not get larger ones.
const LEAST = 110
const MOST_LINES = 6

// How wide the longest line is when a heading may have one line, two, and so on, in pixels of its letters.
export function sizesOf(pieces: Piece[]): number[] {
  const own = pieces.map(({ letters }) => letters.reduce((sum, letter) => sum + widthOf(letter), 0))
  const gaps = pieces.map(({ after }) => (after === ' ' ? BLANK : 0))
  const ends = pieces.map(({ after }) => (after === '\u00ad' ? HYPHEN : 0))

  const linesIn = (limit: number) => {
    let [lines, at] = [1, 0]
    own.forEach((width, i) => {
      if (at > 0 && at + width + ends[i] > limit) [lines, at] = [lines + 1, 0]
      at += width + gaps[i]
    })
    return lines
  }
  // A longest line is some run of pieces, so no other width needs a try.
  const runs = own
    .flatMap((_, from) => {
      let at = 0
      return own.slice(from).map((width, i) => {
        at += width + (i > 0 ? gaps[from + i - 1] : 0)
        return at + ends[from + i]
      })
    })
    .filter((run) => run >= Math.max(...own))
    .sort((a, b) => a - b)

  const sizes: number[] = []
  for (let lines = 1; lines <= Math.min(own.length, MOST_LINES); lines++) {
    const size = Math.max(LEAST, (runs.find((run) => linesIn(run) <= lines) ?? 0) - 2)
    if (size === sizes.at(-1)) break
    sizes.push(size)
  }
  return sizes
}
