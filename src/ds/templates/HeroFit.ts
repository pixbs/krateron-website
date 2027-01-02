// Where a scene finds its place: the size of the first screen, one pixel of its picture, and the middle and the radius
// of what it shows, all in pixels of the page.
export type Fit = {
  height: number
  k: number
  middle: [number, number]
  radius: number
  width: number
}

// Makes k and p whole pixels of the screen. It runs as a script within the page before anything is painted and again
// at each change of size, so it is written into the page as text and may name nothing that stands outside of it.
export function fit(home: HTMLElement): Fit {
  const find = (part: string) => home.querySelector<HTMLElement>(`.home__${part}`)!
  const [heading, room] = [find('heading'), find('room')]
  const [width, dpr] = [home.clientWidth, devicePixelRatio]
  const seen = Math.min(innerHeight, home.clientHeight)
  const upright = getComputedStyle(room).display !== 'none'

  const fits = upright
    ? Math.min(width, 820) / (width < 600 ? 260 : 328)
    : Math.min((seen * 0.73) / 315, width / 640)
  const k = Math.max(Math.floor(fits * dpr), Math.ceil((upright ? 1 : 1.5) * dpr)) / dpr
  const margin = (upright ? 12 : 30) * k
  const [lead, gap] = [Number(heading.dataset.lead), Number(heading.dataset.gap)]
  const most = Math.max(
    ...heading.dataset.sizes!.split(' ').map((size, more) => {
      const high = upright && !more ? Infinity : (seen * 0.27) / (lead * (more + 1) - gap)
      return Math.min((width - 2 * margin) / Number(size), high)
    }),
  )
  // Small letters stay as they are where whole pixels would cost them more than a third.
  const whole = Math.floor(most * dpr) / dpr
  const p = whole < (most * 2) / 3 ? most : whole

  const rule = `:root{--k:${k}px}`
  const style = home.querySelector('style')!
  if (style.textContent !== rule) style.textContent = rule
  heading.style.setProperty('--p', `${p}px`)
  heading.toggleAttribute('data-low', !upright && k > fits)

  const box = room.getBoundingClientRect()
  const top = box.top - home.getBoundingClientRect().top
  const radius = upright
    ? Math.min(width * 0.47, box.height * 0.5 - 2 * k)
    : Math.min(seen * 0.4, width * 0.27)
  const lines = Math.round(heading.clientHeight / (lead * p))
  return {
    height: home.clientHeight,
    k,
    middle: upright
      ? [width / 2, top + box.height * 0.55]
      : [width - margin - radius - 6 * k, 30 * k + (lead * lines - gap) * p + radius],
    radius,
    width,
  }
}
