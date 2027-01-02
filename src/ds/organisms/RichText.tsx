import type { DefaultNodeTypes, SerializedBlockNode } from '@payloadcms/richtext-lexical'
import { RichText as Lexical, type JSXConvertersFunction } from '@payloadcms/richtext-lexical/react'

import { HOME, type Language, pathOf, toAddress, toHref } from '@/i18n/address'
import type { FactsBlock, TextBlock } from '@/payload-types'

import { Facts } from './Facts'

type Nodes = DefaultNodeTypes | SerializedBlockNode<FactsBlock>

const opens = (newTab?: boolean | null) =>
  newTab ? { rel: 'noopener noreferrer', target: '_blank' } : {}

// A link to a page that is not published leads to the first page, and a typed link stays in the language as everywhere.
const converters =
  (language: Language): JSXConvertersFunction<Nodes> =>
  ({ defaultConverters }) => ({
    ...defaultConverters,
    autolink: ({ node, nodesToJSX }) => (
      <a href={toHref(language, node.fields.url)} {...opens(node.fields.newTab)}>
        {nodesToJSX({ nodes: node.children })}
      </a>
    ),
    link: ({ node, nodesToJSX }) => {
      const { doc, linkType, newTab, url } = node.fields
      const page = doc?.value
      const slug = typeof page === 'object' && 'slug' in page ? String(page.slug) : HOME
      return (
        <a
          href={linkType === 'internal' ? toAddress(language, pathOf(slug)) : toHref(language, url)}
          {...opens(newTab)}
        >
          {nodesToJSX({ nodes: node.children })}
        </a>
      )
    },
    blocks: {
      facts: ({ node }: { node: SerializedBlockNode<FactsBlock> }) => (
        <Facts items={node.fields.items} language={language} />
      ),
    },
  })

// What somebody has written in the editor, without a box of its own.
export const RichText = (props: { data: TextBlock['body']; language: Language }) => (
  <Lexical
    converters={converters(props.language)}
    data={props.data as Parameters<typeof Lexical>[0]['data']}
    disableContainer
  />
)
