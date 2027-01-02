import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

import config from '@payload-config'
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { fill } from '@/fill'
import { type Language, languages, toHref } from '@/i18n/address'
import type { FactsBlock, FormBlock, HeroBlock, Page, TextBlock } from '@/payload-types'

let payload: Payload
let written: string[]

const names = ['home', 'privacy', 'imprint', 'support']
const survey = JSON.parse(readFileSync('words/survey.json', 'utf8'))
const trusted = { fallbackLocale: false, overrideAccess: true } as const

// The site of today, which scripts/build.mjs makes out of `words` by itself.
const today = mkdtempSync(path.join(tmpdir(), 'today-'))
const htmlOf = (name: string, language: Language) =>
  readFileSync(path.join(today, language, `${name.replace('home', 'index')}.html`), 'utf8')

const signs: Record<string, string> = { amp: '&', lt: '<', quot: '"', shy: '\u00ad' }
// A text with its links as [text](address).
const textOf = (html: string) =>
  html
    .replace(/<a href="(.+?)">(.+?)<\/a>/g, '[$2]($1)')
    .replaceAll('<br>', '\n')
    .replaceAll('<wbr>', '\u200b')
    .replace(/<.+?>/g, '')
    .replace(/&([a-z]+);/g, (_, sign) => signs[sign])
const metaOf = (html: string, name: string) =>
  textOf(html.match(new RegExp(`<meta (?:name|property)="${name}" content="(.+?)">`))![1])

// Every line of a page of today, in its order.
const shownToday = (html: string) =>
  [...html.match(/<main>(.+)<\/main>/s)![1].matchAll(/<(h1|h2|p|dt|dd)(.*?)>(.+?)<\/\1>/gs)].map(
    ([, , attributes, line]) => (attributes.match(/id="(.+?)"/)?.[1] ?? '') + textOf(line),
  )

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
const linesOf = (body: TextBlock['body']): string[] =>
  (body.root.children as Node[]).flatMap((node) =>
    node.type === 'block'
      ? node.fields!.items!.flatMap(({ name, text }) => [name, ...linesOf(text)])
      : [lineOf(node)],
  )
// The same of a page in the database.
const shownNow = ({ sections, title }: Page) => [
  title,
  ...(sections as TextBlock[]).flatMap(({ anchor, body, heading, note }) => [
    ...(heading ? [(anchor ?? '') + heading] : []),
    ...(note ? [note] : []),
    ...linesOf(body),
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
  // Neither side names the postal address here.
  delete process.env.ADDRESS
  const { build } = await import('../../scripts/build.mjs')
  build(pathToFileURL(`${today}/`))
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

afterAll(() => rmSync(today, { recursive: true }))

describe('the site of today in the database', () => {
  it('is written whole', () => {
    expect(written).toEqual(['site', ...names, 'survey'])
  })

  it.each(languages)('has every line, link and description of its pages, in %s', async (one) => {
    for (const name of names) {
      const html = htmlOf(name, one)
      const page = await pageOf(name, one)
      expect(page._status).toBe('published')
      expect(page.searchTitle).toBe(textOf(html.match(/<title>(.+?)<\/title>/)![1]))
      expect(page.description).toBe(metaOf(html, 'description'))
      if (name !== 'home') expect(shownNow(page), name).toEqual(shownToday(html))
    }
  })

  it.each(languages)('has the first screen, in %s', async (one) => {
    const html = htmlOf('home', one)
    const { sections, structured } = await pageOf('home', one)
    const { heading, lines, links, scene } = sections![0] as HeroBlock
    expect(scene).toBe('planet')
    expect([heading, ...lines!.map(({ text }) => text)]).toEqual(shownToday(html))
    const badges = [
      ...html.matchAll(/class="badge" href="(.+?)">.+?<b>(.+?)<\/b><i>(.+?)<\/i>/gs),
    ].map(([, to, label, note]) => [to, textOf(label), textOf(note)])
    expect(badges).toHaveLength(3)
    expect(links!.map(({ label, note, url }) => [toHref(one, url), label, note])).toEqual(badges)
    expect(links!.map(({ icon }) => icon)).toEqual(['phone', 'android', 'star'])
    const thing = JSON.parse(html.match(/ld\+json">(.+?)<\/script>/s)![1])
    expect(structured).toMatchObject({
      kind: 'game',
      about: thing.description,
      genre: thing.genre,
      systems: thing.operatingSystem.split(', '),
      platforms: thing.gamePlatform,
      price: 0,
      author: { name: thing.author.name, url: thing.author.url },
    })
  })

  it.each(languages)('has the links and the picture to share, in %s', async (one) => {
    const html = htmlOf('home', one)
    const site = await payload.findGlobal({ ...trusted, slug: 'site', depth: 1, locale: one })
    expect(site.name).toBe(metaOf(html, 'og:site_name'))
    const shown = html.match(/<nav.+?<\/nav>/)![0]
    expect(site.links!.map(({ label, url }) => `[${label}](${toHref(one, url)})`).join('')).toBe(
      textOf(shown),
    )
    expect(site.share).toMatchObject({ alt: metaOf(html, 'og:image:alt'), width: 1200 })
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
    expect(linesOf(form.confirmationMessage as TextBlock['body'])).toEqual(asked.thanks)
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
