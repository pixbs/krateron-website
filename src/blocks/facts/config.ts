import {
  BoldFeature,
  InlineToolbarFeature,
  lexicalEditor,
  LinkFeature,
  ParagraphFeature,
} from '@payloadcms/richtext-lexical'
import type { Block } from 'payload'

// Names with what there is to say about each, within a running text.
export const Facts: Block = {
  slug: 'facts',
  interfaceName: 'FactsBlock',
  custom: { forAgents: 'A list of names, each with a text beside it, within a running text.' },
  fields: [
    {
      name: 'items',
      type: 'array',
      required: true,
      minRows: 1,
      labels: { singular: 'Fact', plural: 'Facts' },
      fields: [
        { name: 'name', type: 'text', required: true },
        {
          name: 'text',
          type: 'richText',
          required: true,
          editor: lexicalEditor({
            features: [
              ParagraphFeature(),
              BoldFeature(),
              LinkFeature({ enabledCollections: ['pages'] }),
              InlineToolbarFeature(),
            ],
          }),
        },
      ],
    },
  ],
}
