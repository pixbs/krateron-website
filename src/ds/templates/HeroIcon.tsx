import type { HeroBlock } from '@/payload-types'

export type Icon = Exclude<
  NonNullable<HeroBlock['links']>[number]['icon'],
  'none' | null | undefined
>

// Each on a grid of 20 by 20 pixels.
const icons: Record<Icon, string> = {
  phone: 'M5 0h10v1h1v18h-1v1H5v-1H4V1h1zM8 2v2h4V2zM7 17v1h6v-1z',
  android:
    'M3 0h1v1h2v1h1v1h2v1h2v1h1v1h2v1h2v1h1v1h2v2h-2v1h-1v1h-2v1h-2v1h-1v1H9v1H7v1H6v1H4v1H3z',
  star: 'M9 0h2v6h1v1h1v1h1v1h6v2h-6v1h-1v1h-1v1h-1v6H9v-6H8v-1H7v-1H6v-1H0V9h6V8h1V7h1V6h1z',
}

export const HeroIcon = ({ name }: { name: Icon }) => (
  <svg aria-hidden="true" className={`badge__${name}`} fillRule="evenodd" viewBox="0 0 20 20">
    <path d={icons[name]} />
  </svg>
)
