import {
  BlocksFeature,
  BoldFeature,
  HeadingFeature,
  InlineToolbarFeature,
  ItalicFeature,
  lexicalEditor,
  LinkFeature,
  OrderedListFeature,
  ParagraphFeature,
  UnorderedListFeature,
} from '@payloadcms/richtext-lexical'
import type { Block } from 'payload'

import { Facts } from '@/blocks/facts/config'
import { anchor, heading, preview } from '@/fields/block'

// Running text, holding only what the Text template draws.
export const Text: Block = {
  slug: 'text',
  interfaceName: 'TextBlock',
  custom: {
    forAgents: 'Running text with headings, lists, links and lists of facts.',
  },
  admin: preview('text'),
  fields: [
    heading,
    anchor,
    {
      name: 'note',
      type: 'text',
      admin: { description: 'A quieter line before the text, for example its date.' },
    },
    {
      name: 'body',
      type: 'richText',
      required: true,
      editor: lexicalEditor({
        features: [
          ParagraphFeature(),
          HeadingFeature({ enabledHeadingSizes: ['h2', 'h3'] }),
          UnorderedListFeature(),
          OrderedListFeature(),
          BoldFeature(),
          ItalicFeature(),
          LinkFeature({ enabledCollections: ['pages'] }),
          BlocksFeature({ blocks: [Facts] }),
          InlineToolbarFeature(),
        ],
      }),
    },
  ],
}
