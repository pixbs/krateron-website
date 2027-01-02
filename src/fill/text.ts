import type { Language } from '@/i18n/address'
import type { FactsBlock, TextBlock } from '@/payload-types'

import { box, id, link, type Node, paragraph, plain, richText } from './rich'
import { placesOf, wordsOf } from './words'

type Section = { nodes: Node[]; anchor?: string; heading?: string; note?: string }

const OWNER = 'Dimm Kyselov'

// What a page is written with. A line is named as in `words`, without the page in front.
function writer(page: string, language: Language) {
  const say = wordsOf(language)
  const places = placesOf(language)
  const placed = (place: string) => {
    if (!places[place]) throw new Error(`${page}, ${language}: nothing for {${place}}`)
    return places[place]
  }
  // [text](address) is a link, a mail address in curly brackets too.
  const inline = (text: string): Node[] =>
    text
      .split(/(\[[^\]]+\]\([^)]+\)|\{[a-z]+\}|\n)/)
      .filter(Boolean)
      .map((part) => {
        if (part === '\n') return { type: 'linebreak', version: 1 }
        const [, label, to] = part.match(/^\[(.+)\]\((.+)\)$/) ?? []
        if (label)
          return link(
            label,
            to.replace(/\{([a-z]+)\}/g, (_, place) => placed(place)),
          )
        const [, place] = part.match(/^\{([a-z]+)\}$/) ?? []
        if (!place) return plain(part)
        const [, mail] = placed(place).match(/^mailto:(.+)$/) ?? []
        return mail ? link(mail, placed(place)) : plain(placed(place))
      })

  const line = (name: string) => say(`${page}.${name}`)
  const free = (text: string) => paragraph(inline(text))
  const text = (name: string) => free(line(name))
  const heading = (name: string): Node => ({
    ...box,
    type: 'heading',
    version: 1,
    children: inline(line(name)),
    tag: 'h2',
  })
  const facts = (...items: [name: string, text: string][]): Node => ({
    type: 'block',
    version: 2,
    format: '',
    fields: {
      id: id(),
      blockName: '',
      blockType: 'facts',
      items: items.map(([name, text]) => ({
        id: id(),
        name,
        text: richText([free(text)]) as FactsBlock['items'][number]['text'],
      })),
    },
  })
  return {
    facts,
    free,
    heading,
    line,
    text,
    // A heading with the text that has its name.
    chapter: (name: string) => [heading(name), text(`${name}.text`)],
    // Facts whose names and texts are lines of one chapter.
    about: (chapter: string, ...names: string[]) =>
      facts(
        ...names.map((name): [string, string] => [
          line(`${chapter}.${name}`),
          line(`${chapter}.${name}.text`),
        ]),
      ),
  }
}

// The sections of each page, in the order they are read.
const pages = {
  privacy: ({ about, chapter, facts, free, heading, line, text }) => [
    {
      note: line('date'),
      nodes: [
        text('short'),
        heading('who'),
        free(`${OWNER}, {address}\n{mail}`),
        ...chapter('saves'),
        about('saves', 'apple', 'android', 'web', 'delete'),
        text('saves.law'),
        text('saves.offline'),
        ...chapter('connect'),
        about('connect', 'center', 'cloud', 'play', 'device', 'seen', 'end', 'delete'),
        text('connect.law'),
        text('connect.law.cloud'),
        text('connect.who'),
        facts(['Apple', line('connect.apple')], ['Google', line('connect.google')]),
        ...chapter('stores'),
        facts(['Apple', line('stores.apple')], ['Google', line('stores.google')]),
        text('stores.show'),
        text('stores.test'),
        text('stores.review'),
        ...chapter('site'),
        about('site', 'what', 'why', 'long', 'usa'),
        text('site.cookies'),
        ...chapter('survey'),
        about('survey', 'what', 'why', 'long', 'where'),
        heading('write'),
        about('write', 'mail', 'github'),
        ...chapter('rights'),
        text('rights.free'),
        text('rights.complain'),
      ],
    },
    {
      anchor: 'object',
      heading: line('object'),
      nodes: [text('object.text'), ...chapter('children'), ...chapter('changes')],
    },
  ],
  imprint: ({ chapter, facts, line }) => [
    {
      note: line('law'),
      nodes: [
        facts(
          [line('responsible'), OWNER],
          [line('address'), '{address}'],
          [line('mail'), '{mail}'],
        ),
        ...chapter('marks'),
        ...chapter('letters'),
      ],
    },
  ],
  support: ({ chapter, line, text }) => [
    { nodes: [text('write'), text('issue')] },
    {
      anchor: 'android',
      heading: line('android'),
      nodes: [text('android.text'), ...chapter('progress')],
    },
  ],
} satisfies Record<string, (write: ReturnType<typeof writer>) => Section[]>

// A page of text in a language.
export function textPage(name: keyof typeof pages, language: Language) {
  const write = writer(name, language)
  return {
    title: write.line('name'),
    searchTitle: write.line('title'),
    description: write.line('description'),
    sections: pages[name](write).map(({ nodes, ...section }: Section): TextBlock => ({
      blockType: 'text',
      ...section,
      body: richText(nodes) as TextBlock['body'],
    })),
  }
}
