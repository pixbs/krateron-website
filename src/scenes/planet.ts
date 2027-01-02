import type { Draw, Place } from '.'

// What public/assets/planet.wasm offers, which planet/lib.rs makes out of the game.
export type Game = {
  at: () => number
  frame: (seconds: number) => number
  go: (planet: number) => void
  hold: (on: boolean) => void
  lay: (width: number, height: number, x: number, y: number, radius: number) => void
  memory: WebAssembly.Memory
  moves: () => number
  prepare: (planet: number) => void
  pull: (across: number, down: number) => void
  start: (points: number) => void
  still: (on: boolean) => void
  tone: (tone: number) => number
  words: (left: number, top: number, right: number, bottom: number) => void
}

const PLANETS = 6
// Milliseconds until the next planet comes.
const STAYS = 14000

// Small planets, one after the other. A finger turns the planet, a tap calls the next one.
export const draw: Draw = async (canvas, onTones) => {
  const brush = canvas.getContext('2d', { alpha: false })!
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  const { instance } = await WebAssembly.instantiateStreaming(fetch('/assets/planet.wasm'))
  const game = instance.exports as unknown as Game
  const over = new AbortController()

  let place: Place | undefined
  let middle = [0, 0, 0]
  let held: { far: number; from: number[] } | null = null
  let fresh = true
  let ready = -1
  let night = -1
  let last = performance.now()
  let rest = last
  let next = 0

  const following = () => (game.at() + 1) % PLANETS

  function lay(to: Place) {
    place = to
    const { height, k, width } = to
    middle = [...to.middle, to.radius].map((length) => Math.round(length / k))
    // A new size wipes the picture black, so it is painted again at once.
    canvas.width = Math.ceil(width / k)
    canvas.height = Math.ceil(height / k)
    canvas.style.width = `${canvas.width * k}px`
    canvas.style.height = `${canvas.height * k}px`
    game.lay(canvas.width, canvas.height, middle[0], middle[1], middle[2])
    game.words(0, 0, 0, 0)
    for (const [left, top, right, bottom] of to.words) {
      const at = (length: number, more: number) => Math.round(length / k) + more
      game.words(at(left, -5), at(top, -5), at(right, 5), at(bottom, 5))
    }
    paint(0)
  }

  function go(now: number) {
    next = requestAnimationFrame(go)
    const seconds = Math.min(0.1, (now - last) / 1000)
    if (!fresh && (calm.matches ? !held : !game.moves() && seconds < 0.04)) return
    last = now
    fresh = false
    if (!held && !calm.matches) {
      // The first picture of a planet takes longest: it is made while nobody waits for it.
      if (now - rest > 3000 && ready !== following()) game.prepare((ready = following()))
      if (now - rest > STAYS) {
        game.go(following())
        rest = now
      }
    }
    paint(seconds)
  }

  function paint(seconds: number) {
    const { height, width } = canvas
    const from = game.frame(seconds)
    const picture = new Uint8ClampedArray(
      game.memory.buffer as ArrayBuffer,
      from,
      width * height * 4,
    )
    brush.putImageData(new ImageData(picture, width, height), 0, 0)
    canvas.hidden = false
    colour()
  }

  // The words take the tones of the planet that is there.
  function colour() {
    if (game.tone(0) === night) return
    night = game.tone(0)
    const light = (tone: number) =>
      [16, 8, 0].reduce(
        (sum, by, i) => sum + (((tone >> by) & 255) / 255) ** 2.2 * [0.21, 0.72, 0.07][i],
        0.05,
      )
    const snow = game.tone(3)
    // The first one that can be read on the night, by WCAG 2.2, 1.4.3.
    const quiet = [2, 10, 11].map(game.tone).find((tone) => light(tone) / light(night) > 4.6)
    const written = (tone: number) => `#${tone.toString(16).padStart(6, '0')}`
    onTones({
      night: written(night),
      quiet: written(quiet ?? snow),
      shade: written(game.tone(1)),
      snow: written(snow),
    })
  }

  const spot = (event: PointerEvent) => {
    const box = canvas.getBoundingClientRect()
    return [event.clientX - box.left, event.clientY - box.top].map((way) => way / (place?.k ?? 1))
  }
  const hits = (event: PointerEvent) => {
    const [x, y] = spot(event)
    return Math.hypot(x - middle[0], y - middle[1]) < middle[2] * 1.08
  }
  const on = (
    name: 'pointercancel' | 'pointerdown' | 'pointermove' | 'pointerup',
    does: (event: PointerEvent) => void,
  ) => canvas.addEventListener(name, does, { signal: over.signal })

  on('pointerdown', (event) => {
    if (!hits(event)) return
    canvas.setPointerCapture(event.pointerId)
    held = { far: 0, from: spot(event) }
    game.hold(true)
    canvas.style.cursor = 'grabbing'
  })
  on('pointermove', (event) => {
    if (!held) {
      canvas.style.cursor = hits(event) ? 'grab' : ''
      return
    }
    const { from } = held
    const way = spot(event).map((to, i) => Math.round(to - from[i]))
    held.far += Math.abs(way[0]) + Math.abs(way[1])
    held.from = from.map((at, i) => at + way[i])
    game.pull(way[0], way[1])
  })
  const release = (event: PointerEvent) => {
    if (!held) return
    if (event.type === 'pointerup' && held.far < 4) game.go(following())
    held = null
    rest = performance.now()
    fresh = true
    game.hold(false)
    canvas.style.cursor = 'grab'
  }
  on('pointerup', release)
  on('pointercancel', release)

  game.start(2)
  const still = () => {
    game.still(calm.matches)
    fresh = true
  }
  calm.addEventListener('change', still, { signal: over.signal })
  still()

  const run = (moves: boolean) => {
    cancelAnimationFrame(next)
    if (!moves) return
    last = rest = performance.now()
    next = requestAnimationFrame(go)
  }
  return {
    lay,
    run,
    stop: () => {
      run(false)
      over.abort()
    },
  }
}
