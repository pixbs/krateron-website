import { type APIRequestContext, expect, type FullConfig, request } from '@playwright/test'

import { paragraph, plain, richText } from '../../src/fill/rich'

// The pages of the test of blocks: how many links their first screen has, and whether one word has no place to break.
export const cases = {
  'blocks-one': { links: 1, long: false },
  'blocks-six': { links: 6, long: false },
  'blocks-long': { links: 6, long: true },
}

// Words of no site, in two languages.
export const words = {
  en: {
    title: 'A page of parts',
    heading: 'Title',
    text: 'A sentence that says nothing and is long enough to need a second line on a phone.',
    label: 'Label',
    long: 'Incomprehensibilities'.repeat(4),
  },
  ja: {
    title: '部品のページ',
    heading: '見出し',
    text: '何も言わない文ですが、電話の画面では二行目が必要になるくらいの長さがあります。',
    label: '項目',
    long: 'とても長い言葉'.repeat(12),
  },
}
export type Spoken = keyof typeof words

const kinds = ['text', 'email', 'textarea', 'select', 'checkbox', 'radio', 'range', 'checkboxes']
// What a reader meets of them, where each choice has two options.
export const controls = { textbox: 3, combobox: 1, radio: 2, slider: 1, checkbox: 3 } as const

const formOf = (language: Spoken, long: boolean) => {
  const { label, text, ...say } = words[language]
  const end = long ? ` ${say.long}` : ''
  return {
    title: 'blocks',
    fields: kinds.map((blockType) => ({
      blockType,
      name: blockType,
      label: `${label} ${blockType}${end}`,
      help: text + end,
      required: blockType === 'range',
      ...(['select', 'radio', 'range', 'checkboxes'].includes(blockType) && {
        options: [1, 2].map((at) => ({ label: `${label} ${at}${end}`, value: `value-${at}` })),
      }),
    })),
  }
}

// Text, form, hero, text: an order no page of the site has.
const pageOf = (slug: keyof typeof cases, language: Spoken, form: number) => {
  const { links, long } = cases[slug]
  const say = words[language]
  const end = long ? ` ${say.long}` : ''
  const text = {
    blockType: 'text',
    heading: say.heading + end,
    note: say.text + end,
    body: richText([paragraph([plain(say.text + end)])]),
  }
  return {
    title: say.title + end,
    description: `${say.text} ${slug}`,
    hidden: true,
    slug,
    sections: [
      text,
      { blockType: 'form', heading: say.heading + end, text: say.text + end, form },
      {
        blockType: 'hero',
        heading: say.heading + end,
        lines: [{ text: say.text + end }, { text: say.text }],
        links: Array.from({ length: links }, (_, at) => ({
          label: `${say.label} ${at + 1}${end}`,
          note: say.text + end,
          url: '/',
          icon: at % 2 ? 'none' : 'star',
        })),
        scene: 'planet',
      },
      text,
    ],
    _status: 'published',
  }
}

const write = async (
  api: APIRequestContext,
  method: 'patch' | 'post',
  route: string,
  data: object,
) => {
  const response = await api[method](`/api${route}`, { data })
  expect(response.ok(), await response.text()).toBe(true)
  return (await response.json()).doc as { id: number }
}

const remove = async (api: APIRequestContext) => {
  for (const [collection, where] of [
    ['pages', `where[slug][in]=${Object.keys(cases)}`],
    ['forms', 'where[title][equals]=blocks'],
  ])
    expect((await api.delete(`/api/${collection}?${where}`)).ok()).toBe(true)
}

// Payload's REST API, as the first admin reaches it.
export const asAdmin = (baseURL: string) =>
  request.newContext({
    baseURL,
    extraHTTPHeaders: { Authorization: `JWT ${process.env.ADMIN_TOKEN}` },
  })

// Writes the pages of the tests once for the whole run, on top of what `pnpm fill` wrote, and takes them away after it.
export default async function content(config: FullConfig) {
  const baseURL = config.projects[0].use.baseURL!
  const guest = await request.newContext({ baseURL })
  const signedIn = await guest.post('/api/users/login', {
    data: { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD },
  })
  expect(signedIn.ok(), 'The first admin signs in with what .env says').toBe(true)
  // Playwright hands the environment on to every worker.
  process.env.ADMIN_TOKEN = (await signedIn.json()).token
  const api = await asAdmin(baseURL)
  // What a run that was stopped has left.
  await remove(api)

  for (const slug of Object.keys(cases) as (keyof typeof cases)[]) {
    const { long } = cases[slug]
    const { id: form } = await write(api, 'post', '/forms?locale=en', formOf('en', long))
    await write(api, 'patch', `/forms/${form}?locale=ja`, formOf('ja', long))
    const { id } = await write(api, 'post', '/pages?locale=en', pageOf(slug, 'en', form))
    await write(api, 'patch', `/pages/${id}?locale=ja`, pageOf(slug, 'ja', form))
  }

  return async () => {
    await remove(api)
    await Promise.all([api.dispose(), guest.dispose()])
  }
}
