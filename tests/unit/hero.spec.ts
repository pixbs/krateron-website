import { describe, expect, it } from 'vitest'

import { piecesOf, sizesOf } from '@/ds/templates/HeroLetters'

const words = (text: string, language: Parameters<typeof piecesOf>[1] = 'en') =>
  piecesOf(text, language).map(({ letters }) => letters.join(''))

const sizes = (text: string) => sizesOf(piecesOf(text, 'en'))

describe('the heading of a first screen', () => {
  it('is as wide as today with eight letters, and no larger with fewer', () => {
    expect(sizes('Krateron')).toEqual([110])
    expect(sizes('Go')).toEqual([110])
  })

  it('gets smaller with each letter more', () => {
    expect(sizes('Krateronen')).toEqual([138])
    expect(sizes('WWWWWWWW')).toEqual([142])
  })

  it('counts what capitals take: ß is two of them', () =>
    expect(sizes('Straßenbahn')).toEqual(sizes('STRASSENBAHN')))

  it('may take more lines where that leaves room for larger letters', () =>
    expect(sizes('Hello wide world')).toEqual([208, 128, 110]))

  it('breaks Japanese between words, and never before a closing sign', () => {
    const parts = words('小さな星で戦う、「戦略ゲーム」。', 'ja')
    expect(parts.length).toBeGreaterThan(2)
    expect(parts.join('')).toBe('小さな星で戦う、「戦略ゲーム」。')
    expect(parts.filter((part) => /^[、。」]|「$/.test(part))).toEqual([])
  })

  it('breaks where the text says so', () => {
    expect(words('星で\u200b戦う', 'ja')).toEqual(['星で', '戦う'])
    expect(piecesOf('Haus\u00adboot', 'de')[0].after).toBe('\u00ad')
  })
})
