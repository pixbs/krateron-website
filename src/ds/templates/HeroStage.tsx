'use client'

import { createContext, Fragment, type ReactNode, useContext, useEffect, useRef } from 'react'

import { type Drawn, type SceneName, scenes } from '@/scenes'

import { fit } from './HeroFit'
import type { Piece } from './HeroLetters'

const Opens = createContext(false)

// Around the hero a page begins with, whose heading is the one of the page.
export const Opening = ({ children }: { children: ReactNode }) => <Opens value>{children}</Opens>

// So many letters fall one after the other; the more there are, the closer they follow.
const FALLING = 16

// Each letter falls into its place by itself, so the whole is read out from the label.
export function HeroHeading(props: {
  id?: string
  label: string
  high: number
  // The name of the site stays as it is when a browser translates the page.
  isName: boolean
  pieces: Piece[]
  sizes: number[]
}) {
  const { high, id, isName, label, pieces, sizes } = props
  // Between two lines, which one word never has.
  const gap = pieces.length > 1 ? 4 : 0
  const lead = high + gap
  const Tag = useContext(Opens) ? 'h1' : 'h2'
  const pace = Math.min(1, FALLING / pieces.reduce((sum, { letters }) => sum + letters.length, 0))
  const starts = pieces.map((_, at) =>
    pieces.slice(0, at).reduce((sum, { letters }) => sum + letters.length, 0),
  )
  // The largest letters of all the ways to break it, as HeroFit finds them in whole pixels.
  const p = sizes.map(
    (size, more) =>
      `min((100vw - 2 * var(--m)) / ${size}, ${more ? `27vh / ${lead * (more + 1) - gap}` : 'var(--one-line)'})`,
  )
  return (
    <Tag
      aria-label={label}
      className="home__heading"
      data-gap={gap}
      data-lead={lead}
      data-sizes={sizes.join(' ')}
      id={id}
      style={{ '--gap': gap, '--lead': lead, '--p': `max(${p.join(', ')})` } as React.CSSProperties}
      suppressHydrationWarning
      translate={isName ? 'no' : undefined}
    >
      {pieces.map(({ after, letters }, at) => (
        <Fragment key={at}>
          <span>
            {letters.map((letter, i) => (
              <span key={i} style={{ '--i': (starts[at] + i) * pace } as React.CSSProperties}>
                {letter}
              </span>
            ))}
          </span>
          {at < pieces.length - 1 && after}
        </Fragment>
      ))}
    </Tag>
  )
}

// Keeps the first screen in whole pixels, and draws the scene behind it in a canvas, which stays hidden without one.
export function HeroStage({ scene }: { scene: null | SceneName }) {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const sky = canvas.current!
    const home = sky.closest<HTMLElement>('.home')!
    let drawn: Drawn | undefined
    let gone = false
    let seen = false

    const lay = () => {
      if (gone) return
      const place = fit(home)
      const { left, top } = home.getBoundingClientRect()
      const words = [...home.querySelectorAll('.home__words p, .home__links, .links')].map(
        (one) => {
          const box = one.getBoundingClientRect()
          return [box.left - left, box.top - top, box.right - left, box.bottom - top] as const
        },
      )
      drawn?.lay({ ...place, words })
    }
    lay()
    void document.fonts.ready.then(lay)
    const size = new ResizeObserver(lay)
    size.observe(home)
    // In the live preview of the admin the words change while the page stands.
    const change = new MutationObserver(lay)
    change.observe(home, { characterData: true, childList: true, subtree: true })

    // A scene is fetched when its screen comes into sight, and rests while it is out of it.
    const sight = new IntersectionObserver(async ([{ isIntersecting }]) => {
      const first = isIntersecting && !seen
      seen ||= isIntersecting
      drawn?.run(isIntersecting)
      if (!first || !scene) return
      const { draw } = await scenes[scene]()
      const made = await draw(sky, (tones) => {
        for (const [name, tone] of Object.entries(tones)) home.style.setProperty(`--${name}`, tone)
      })
      if (gone) return made.stop()
      drawn = made
      lay()
      drawn.run(true)
    })
    sight.observe(home)

    return () => {
      gone = true
      for (const one of [size, change, sight]) one.disconnect()
      drawn?.stop()
      sky.hidden = true
      for (const name of ['night', 'shade', 'quiet', 'snow']) home.style.removeProperty(`--${name}`)
    }
  }, [scene])

  return <canvas aria-hidden="true" hidden ref={canvas} />
}
