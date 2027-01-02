import type { Fit } from '@/ds/templates/HeroFit'
import type { HeroBlock } from '@/payload-types'

// The scenes of the block hero. A new one is a file here, a line below and an option in src/blocks/hero/config.ts.

export type SceneName = Exclude<HeroBlock['scene'], 'none' | null | undefined>

// The colours a scene gives to the words before it.
export type Tones = Record<'night' | 'quiet' | 'shade' | 'snow', string>

// Where it finds its place, and the boxes it keeps clear: left, top, right, bottom.
export type Place = Fit & { words: (readonly [number, number, number, number])[] }

export type Drawn = { lay: (place: Place) => void; run: (on: boolean) => void; stop: () => void }

export type Draw = (canvas: HTMLCanvasElement, onTones: (tones: Tones) => void) => Promise<Drawn>

// Each is fetched only where it is chosen.
export const scenes: Record<SceneName, () => Promise<{ draw: Draw }>> = {
  planet: () => import('./planet'),
}
