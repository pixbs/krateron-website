import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

import type { Game } from '@/scenes/planet'

it('the module draws six planets, each in tones of its own', async () => {
  const { instance } = await WebAssembly.instantiate(readFileSync('public/assets/planet.wasm'))
  const game = instance.exports as unknown as Game
  const [width, height] = [240, 240]
  const nights = new Set<number>()
  game.start(2)
  game.still(true)
  game.lay(width, height, 120, 130, 90)
  for (let planet = 0; planet < 6; planet++) {
    game.go(planet)
    // May move the memory, so it is read after it.
    const from = game.frame(0)
    const pixels = new Uint32Array(game.memory.buffer, from, width * height)
    expect(game.at()).toBe(planet)
    expect(new Set(pixels).size, `planet ${planet} is empty`).toBeGreaterThan(6)
    nights.add(game.tone(0))
  }
  expect(nights.size).toBe(6)
})
