import type { MetadataRoute } from 'next'

import { origin } from '@/i18n/address'

// The pages are for every crawler, with the pictures and icons they name; the admin and the API are not.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: ['/', '/api/media/file/'], disallow: ['/admin', '/api/'] },
    sitemap: new URL('/sitemap.xml', origin()).href,
  }
}
