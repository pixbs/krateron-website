import {
  type ComponentProps,
  type CSSProperties,
  type MouseEvent,
  useEffect,
  useRef,
  useState,
} from 'react'

const place = (at: number) => ({ '--at': at }) as CSSProperties

// One of several steps in an order, on the slider of the browser, which lies unseen over the drawing. Its first place
// is no step: there it stands until somebody moves it, and back there it is cleared.
export function Range(
  props: ComponentProps<'input'> & { choose: string; options: { label: string; value: string }[] },
) {
  const { choose, options, ...rest } = props
  const input = useRef<HTMLInputElement>(null)
  const handle = useRef<HTMLSpanElement>(null)
  const [at, setAt] = useState(0)
  const words = [choose, ...options.map(({ label }) => label)]

  // It may have been moved before this code was there.
  useEffect(() => setAt(input.current!.valueAsNumber), [])

  // Safari on a phone moves a slider only by its handle, so a tap beside it moves it here.
  const tap = ({ clientX, currentTarget: slider }: MouseEvent<HTMLInputElement>) => {
    const { left, width } = slider.getBoundingClientRect()
    const own = handle.current!.offsetWidth
    slider.valueAsNumber = ((clientX - left - own / 2) / (width - own)) * options.length
    slider.dispatchEvent(new Event('input', { bubbles: true }))
  }

  return (
    <div className="range" style={{ '--steps': options.length } as CSSProperties}>
      {/* All words lie in one place, so that the slider stays where it is whichever is seen. */}
      <div aria-hidden className="range__words">
        {words.map((word, n) => (
          <span data-on={n === at || undefined} key={n} style={place(n)}>
            {word}
          </span>
        ))}
      </div>
      <div className="range__bar">
        {words.map((_, n) => (
          <span className="range__step" key={n} style={place(n)} />
        ))}
        <span
          className="range__handle"
          data-on={at > 0 || undefined}
          ref={handle}
          style={place(at)}
        />
        <input
          {...rest}
          aria-valuetext={words[at]}
          max={options.length}
          min={0}
          onChange={(event) => setAt(event.currentTarget.valueAsNumber)}
          onClick={tap}
          ref={input}
          type="range"
          value={at}
        />
      </div>
      <div aria-hidden className="range__ends">
        <span>{words[1]}</span>
        <span>{words.at(-1)}</span>
      </div>
    </div>
  )
}
