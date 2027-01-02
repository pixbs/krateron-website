import type { Language } from '@/i18n/address'
import type { FactsBlock, TextBlock } from '@/payload-types'

import { box, id, link, type Node, paragraph, plain, richText } from './rich'
import { placesOf, read, wordsOf } from './words'

type Draft = { nodes: Node[]; anchor?: string; heading?: string; note?: string }

// The sections of a page of text, out of its template of today and the words of a language.
export function textPage(name: string, language: Language) {
  const say = wordsOf(language)
  const places = placesOf(language)
  const placed = (place: string) => {
    if (!places[place]) throw new Error(`${name}, ${language}: nothing for {${place}}`)
    return places[place]
  }
  // {{name}} is a line of the words or a place.
  const said = (html: string) =>
    html.replace(/\{\{([a-z.]+)\}\}/g, (_, key) => (key in places ? `{${key}}` : say(key)))

  // [text](address) is a link, a mail address too, and <br> begins a new line.
  const inline = (html: string): Node[] =>
    said(html)
      .split(/(\[[^\]]+\]\([^)]+\)|\{[a-z]+\}|<br>)/)
      .filter(Boolean)
      .map((part) => {
        if (part === '<br>') return { type: 'linebreak', version: 1 }
        const [, text, to] = part.match(/^\[(.+)\]\((.+)\)$/) ?? []
        if (text)
          return link(
            text,
            to.replace(/\{([a-z]+)\}/g, (_, place) => placed(place)),
          )
        const [, place] = part.match(/^\{([a-z]+)\}$/) ?? []
        if (!place) return plain(part)
        const [, mail] = placed(place).match(/^mailto:(.+)$/) ?? []
        return mail ? link(mail, placed(place)) : plain(placed(place))
      })

  const facts = (html: string): Node => ({
    type: 'block',
    version: 2,
    format: '',
    fields: {
      id: id(),
      blockName: '',
      blockType: 'facts',
      items: [...html.matchAll(/<dt>(.*?)<\/dt><dd>(.*?)<\/dd>/g)].map(([, fact, text]) => ({
        id: id(),
        name: said(fact),
        text: richText([paragraph(inline(text))]) as FactsBlock['items'][number]['text'],
      })),
    },
  })

  const [, main] = read(`today/${name}.html`).match(/\{\{parts\/top\}\}(.*)<\/main>/s) ?? []
  const sections: Draft[] = [{ nodes: [] }]
  const rest = main?.replace(
    /<(h1|h2|p|dl)([^>]*)>(.*?)<\/\1>/gs,
    (_, tag: string, attributes: string, html: string) => {
      const last = sections[sections.length - 1]
      const [, anchor] = attributes.match(/id="(.+?)"/) ?? []
      // The title stands in the page itself.
      if (tag === 'h1') return ''
      // Only a section has a name in a link.
      if (anchor) sections.push({ nodes: [], anchor, heading: said(html) })
      else if (attributes.includes('aside')) last.note = said(html)
      else if (tag === 'h2')
        last.nodes.push({ ...box, type: 'heading', version: 1, children: inline(html), tag: 'h2' })
      else last.nodes.push(tag === 'dl' ? facts(html) : paragraph(inline(html)))
      return ''
    },
  )
  if (rest === undefined || rest.trim()) throw new Error(`today/${name}.html: ${rest?.trim()}`)

  return {
    title: say(`${name}.name`),
    searchTitle: say(`${name}.title`),
    description: say(`${name}.description`),
    sections: sections.map(({ nodes, ...section }): TextBlock => ({
      blockType: 'text',
      ...section,
      body: richText(nodes) as TextBlock['body'],
    })),
  }
}
