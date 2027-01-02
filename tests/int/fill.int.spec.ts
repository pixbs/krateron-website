import { readFileSync } from 'node:fs'

import config from '@payload-config'
import { getPayload, type Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import { fill } from '@/fill'
import { breaks, linesOf, placesOf } from '@/fill/words'
import { type Language, languages } from '@/i18n/address'
import type { FactsBlock, FormBlock, HeroBlock, Page, TextBlock } from '@/payload-types'

let payload: Payload
let written: string[]

const texts = ['privacy', 'imprint', 'support']
const names = ['home', ...texts]
const survey = JSON.parse(readFileSync('words/survey.json', 'utf8'))
const trusted = { fallbackLocale: false, overrideAccess: true } as const

const MAIL = '[hey@pixbs.com](mailto:hey@pixbs.com)'
// What a page shows that stands in no line of `words`.
const further = [
  'Apple',
  'Google',
  'Dimm Kyselov',
  '(address)',
  MAIL,
  `Dimm Kyselov, (address)\n${MAIL}`,
]

// The lines of `words` whose names begin with this, as a page shows them: in their order, with every place filled.
const linesFrom = (language: Language, start: string) => {
  const places = placesOf(language)
  return [...linesOf(language)]
    .filter(([name]) => name.startsWith(`${start}.`))
    .map(([name, text]) => [
      name,
      text
        .replaceAll('~', breaks(language))
        .replace(/\(\{([a-z]+)\}\)/g, (_, place) => `(${places[place]})`)
        .replace(/\{([a-z]+)\}/g, (_, place) => `[${places[place].slice(7)}](${places[place]})`),
    ])
}
const wordsIn = (language: Language, start: string) =>
  Object.fromEntries(linesFrom(language, start))

type Node = {
  children?: Node[]
  fields?: { url: string } & Partial<FactsBlock>
  text?: string
  type: string
}
const lineOf = (node: Node): string => {
  if (node.type === 'linebreak') return '\n'
  if (node.type === 'text') return node.text!
  const line = node.children!.map(lineOf).join('')
  return node.type === 'link' ? `[${line}](${node.fields!.url})` : line
}
const readOf = (body: TextBlock['body']): string[] =>
  (body.root.children as Node[]).flatMap((node) =>
    node.type === 'block'
      ? node.fields!.items!.flatMap(({ name, text }) => [name, ...readOf(text)])
      : [lineOf(node)],
  )
// Every line of a page in the database, in its order.
const shown = ({ sections, title }: Page) => [
  title,
  ...(sections as TextBlock[]).flatMap(({ body, heading, note }) => [
    ...(heading ? [heading] : []),
    ...(note ? [note] : []),
    ...readOf(body),
  ]),
]

const pageOf = async (slug: string, locale: Language) => {
  const { docs } = await payload.find({
    ...trusted,
    collection: 'pages',
    depth: 0,
    locale,
    where: { slug: { equals: slug } },
  })
  expect(docs).toHaveLength(1)
  return docs[0]
}

beforeAll(async () => {
  // The postal address is no part of the repository: a mark stands in its place.
  delete process.env.ADDRESS
  payload = await getPayload({ config })
  await payload.delete({
    ...trusted,
    collection: 'pages',
    where: { slug: { in: [...names, 'survey'] } },
  })
  // What an earlier run has left: its form and its pictures.
  await payload.delete({
    ...trusted,
    collection: 'forms',
    where: { title: { equals: survey.en.title } },
  })
  const { icon, share, touchIcon } = await payload.findGlobal({
    ...trusted,
    slug: 'site',
    depth: 0,
  })
  await payload.db.drizzle.delete(payload.db.tables.site)
  const pictures = [icon, share, touchIcon].filter((one) => typeof one === 'number')
  await payload.delete({ ...trusted, collection: 'media', where: { id: { in: pictures } } })
  written = await fill(payload)
}, 120_000)

describe('the first content in the database', () => {
  it('is written whole', () => {
    expect(written).toEqual(['site', ...names, 'survey'])
  })

  it.each(languages)('has every line of the pages of text, in %s', async (one) => {
    for (const name of texts) {
      const page = await pageOf(name, one)
      const head = [`${name}.title`, `${name}.description`]
      const lines = linesFrom(one, name)
      expect(page._status).toBe('published')
      expect([page.searchTitle, page.description]).toEqual(
        head.map((line) => wordsIn(one, name)[line]),
      )
      expect(shown(page).filter((line) => !further.includes(line))).toEqual(
        lines.filter(([line]) => !head.includes(line)).map(([, text]) => text),
      )
      // Whoever runs the site is named on both, and nothing tells where.
      const marks = shown(page).join().split('(address)').length - 1
      expect(marks, name).toBe(name === 'support' ? 0 : 1)
    }
  })

  it('has the places that links lead to', async () => {
    const anchorsOf = async (name: string) =>
      ((await pageOf(name, 'en')).sections as TextBlock[]).map(({ anchor }) => anchor ?? '')
    expect(await anchorsOf('support')).toEqual(['', 'android'])
    expect(await anchorsOf('privacy')).toEqual(['', 'object'])
  })

  it.each(languages)('has the first screen, in %s', async (one) => {
    const { description, searchTitle, sections, structured } = await pageOf('home', one)
    const { lines, links } = sections![0] as HeroBlock
    const home = wordsIn(one, 'home')
    const badge = wordsIn(one, 'badge')
    expect({
      'home.title': searchTitle,
      'home.description': description,
      'home.about': structured!.about,
      'home.genre': structured!.genre,
      'home.line': lines![0].text,
      'home.short': lines![1].text,
    }).toEqual(home)
    expect(links!.map(({ icon, note }) => [icon, note])).toEqual([
      ['phone', badge['badge.test']],
      ['android', badge['badge.test']],
      ['star', badge['badge.web']],
    ])
  })

  it.each(languages)('has the links and the picture to share, in %s', async (one) => {
    const site = await payload.findGlobal({ ...trusted, slug: 'site', depth: 1, locale: one })
    expect(site.name).toBe('Krateron')
    expect(
      Object.fromEntries(site.links!.map(({ label, url }) => [url.replace('/', 'link.'), label])),
    ).toEqual(wordsIn(one, 'link'))
    const alt = wordsIn(one, 'share')['share.picture']
    expect(site.share).toMatchObject({ alt, height: 630, width: 1200 })
    expect([site.icon, site.touchIcon]).toMatchObject([{ width: 192 }, { width: 180 }])
    expect(site.sitemap).toMatchObject([{ url: '/play/' }])
  })

  it.each(languages)('has the hidden questionnaire, in %s', async (one) => {
    const asked = survey[one]
    const page = await pageOf('survey', one)
    expect(page).toMatchObject({
      _status: 'published',
      description: asked.welcome[0],
      hidden: true,
      searchTitle: asked.title.replaceAll('~', ''),
      title: asked.title.replaceAll('~', '\u200b'),
    })
    const { form: id, text } = page.sections![0] as FormBlock
    expect(text!.split('\n')).toEqual(asked.welcome)
    const form = await payload.findByID({
      ...trusted,
      id: id as number,
      collection: 'forms',
      depth: 0,
      locale: one,
    })
    expect(form).toMatchObject({ anonymous: true, keepDays: 365 })
    expect(readOf(form.confirmationMessage as TextBlock['body'])).toEqual(asked.thanks)
    const fields = form.fields!.map((field) => ({
      name: field.name,
      type: field.blockType,
      text: field.label,
      help: field.help ?? undefined,
      choices: 'options' in field ? field.options!.map(({ label }) => label) : undefined,
      required: Boolean(field.required),
    }))
    const kinds: Record<string, string> = {
      long: 'textarea',
      one: 'radio',
      several: 'checkboxes',
      step: 'range',
    }
    expect(fields).toEqual(
      asked.questions.map(
        (question: {
          choices?: object
          help?: string
          name: string
          text: string
          type: string
        }) => ({
          ...question,
          type: kinds[question.type],
          help: question.help,
          choices: question.choices && Object.values(question.choices),
          required: false,
        }),
      ),
    )
  })
})

describe('a second run', () => {
  it('changes nothing, and keeps what somebody has written', async () => {
    const { id, title } = await pageOf('support', 'de')
    const change = (text: string) =>
      payload.update({
        ...trusted,
        id,
        collection: 'pages',
        data: { title: text },
        depth: 0,
        locale: 'de',
      })
    await change('Anders')
    const all = () => Promise.all(names.map((name) => pageOf(name, 'de')))
    const before = await all()
    expect(await fill(payload)).toEqual([])
    expect(await all()).toEqual(before)
    expect((await pageOf('support', 'de')).title).toBe('Anders')
    await change(title)
  })
})
