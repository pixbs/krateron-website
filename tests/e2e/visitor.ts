import { expect, test as base } from '@playwright/test'

// Today's addresses, written out: they stay, whatever the code says.
export const languages = [
  ...['en', 'de', 'fr', 'es', 'pt', 'it', 'pl', 'tr', 'id', 'uk', 'ru', 'ja', 'ko'],
  ...['zh-hans', 'zh-hant'],
]
export const pages = ['/', '/privacy', '/imprint', '/support']

// A form sent sooner than a person can type is taken for a machine's.
export const PATIENCE = 3100

// The planet comes late on a busy computer.
export const PLANET = { timeout: 20_000 }

// Every test fails when a page of it throws, logs an error, misses a file, asks another host or keeps a cookie.
export const test = base.extend<{ quiet: void }>({
  quiet: [
    async ({ baseURL, context }, use) => {
      const faults: string[] = []
      const own = new URL(baseURL!).origin
      context.on('request', (request) => {
        const { origin, protocol } = new URL(request.url())
        if (protocol.startsWith('http') && origin !== own) faults.push(`asked ${request.url()}`)
      })
      context.on('response', (response) => {
        // A page that is not there, and a form the server refuses, are answers a test asks for.
        const meant = response.request().isNavigationRequest() || response.url() === `${own}/send`
        if (response.status() >= 400 && !meant)
          faults.push(`${response.status()} ${response.url()}`)
      })
      context.on('weberror', (error) => faults.push(String(error.error())))
      context.on('console', (message) => {
        if (message.type() === 'error' && !message.text().startsWith('Failed to load resource'))
          faults.push(message.text())
      })
      await use()
      expect(faults).toEqual([])
      expect(await context.cookies()).toEqual([])
    },
    { auto: true },
  ],
})

export { expect }
