import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

import { languages, tagOf } from './src/i18n/address'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

// The web game, a Worker of its own. It answers under /play/ of this site, where browsers keep the progress of its players.
const GAME = 'https://krateron.hey-41c.workers.dev'

// The site's own Blob store, named in its token as Payload's storage reads it, so no other store's files are resized.
const store = process.env.BLOB_READ_WRITE_TOKEN?.match(/^vercel_blob_rw_([a-z\d]+)_[a-z\d]+$/i)?.[1]

const blob = store && `https://${store.toLowerCase()}.public.blob.vercel-storage.com`
const dev = process.env.NODE_ENV === 'development'

// Without nonces, so pages stay static: the inline scripts Next.js writes are allowed.
// The admin uploads straight to the Blob store's API and shows its files. A scene may run a module of WebAssembly.
const policy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${dev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  ['img-src', "'self'", 'blob:', 'data:', blob].filter(Boolean).join(' '),
  "font-src 'self'",
  ['connect-src', "'self'", blob && 'https://vercel.com/api/blob/'].filter(Boolean).join(' '),
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join('; ')

const security = [
  { key: 'Content-Security-Policy', value: policy },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  // Another site learns the origin a visitor came from, never the path.
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
]

const nextConfig: NextConfig = {
  // Names this build, so that its cached pages are never those of an earlier one.
  env: { BUILD: Date.now().toString(36) },
  // AGENTS.md points at the docs Next.js ships instead of carrying a copy of its notes.
  agentRules: false,
  poweredByHeader: false,
  // The first page of a language ends in a slash, which src/proxy.ts sees to.
  skipTrailingSlashRedirect: true,
  // The game brings headers of its own.
  headers: async () => [
    { source: '/((?!play/).*)', headers: security },
    // A page says its language in the header as in its tag.
    ...languages.map((one) => ({
      source: `/${one}/:path*`,
      headers: [{ key: 'Content-Language', value: tagOf(one) }],
    })),
  ],
  rewrites: async () => [
    { source: '/play/:path*', destination: `${GAME}/:path*` },
    ...(blob ? [{ source: '/files/:path*', destination: `${blob}/:path*` }] : []),
  ],
  images: {
    // A picture is made at these widths alone, as AVIF or WebP at one quality, and kept 31 days: the plan makes 5,000
    // sizes a month and then stops.
    deviceSizes: [640, 960, 1280, 1920],
    formats: ['image/avif', 'image/webp'],
    qualities: [75],
    imageSizes: [],
    minimumCacheTTL: 2678400,
    localPatterns: [{ pathname: '/api/media/file/**' }],
    // In the cloud a picture is a public file of the Blob store, which its address names.
    remotePatterns: store
      ? [{ protocol: 'https', hostname: `${store.toLowerCase()}.public.blob.vercel-storage.com` }]
      : [],
  },
  turbopack: {
    root: path.resolve(dirname),
  },
}

const config = withPayload(nextConfig, { devBundleServerPackages: false })
const payloadHeaders = config.headers!

// Payload asks every route for the colour scheme, and Critical-CH makes Chrome load each first page twice, so only
// the admin, which reads it, asks.
export default {
  ...config,
  headers: async () =>
    (await payloadHeaders()).map((rule) =>
      rule.headers.some(({ key }) => key === 'Critical-CH')
        ? { ...rule, source: '/admin/:path*' }
        : rule,
    ),
} satisfies NextConfig
