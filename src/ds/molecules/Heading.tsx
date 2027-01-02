// How long the longest piece of a heading is, where a wide sign of Japanese, Korean or Chinese counts as 1.7 letters:
// `wide` is too much for the largest letters on a phone, `long` everywhere.
const sizeOf = (text: string) => {
  const longest = Math.max(
    ...text
      .split(/[\s\u00ad\u200b]/)
      .map((piece) => [...piece].reduce((sum, sign) => sum + (sign > '\u2e80' ? 1.7 : 1), 0)),
  )
  return longest > 13 ? 'wide long' : longest > 7 ? 'wide' : 'short'
}

// A text with places of its own to break, as a zero-width space, breaks there only.
export const wholeOf = (text: string) => (text.includes('\u200b') ? 'whole' : undefined)

// The first heading of a page of text.
export function Heading({ children }: { children: string }) {
  return (
    <h1 className={sizeOf(children)}>
      <span className={wholeOf(children)}>{children}</span>
    </h1>
  )
}
