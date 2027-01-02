import type { MetadataRoute } from 'next'

import { getSite } from '@/data/pages'
import { theme } from '@/ds/atoms/browser'
import { languages } from '@/i18n/address'

// It names no first page, so a home screen opens the page, and the language, it was made from.
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const { icon, name } = await getSite(languages[0])
  return {
    // Without a name, a device takes the title of the page.
    name: name || undefined,
    theme_color: theme,
    background_color: theme,
    icons: icon ? [{ src: icon.url, sizes: icon.sizes, type: icon.type }] : undefined,
  }
}
