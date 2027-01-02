import type { Block } from 'payload'

import { anchor, heading, preview, url } from '@/fields/block'

// The first screen of a page: a name, what it is about, and the ways on.
export const Hero: Block = {
  slug: 'hero',
  interfaceName: 'HeroBlock',
  custom: {
    forAgents:
      'The first screen of a page: a large heading, one or more lines under it, and links with a second line each.',
  },
  admin: preview('hero'),
  fields: [
    heading,
    anchor,
    {
      name: 'lines',
      type: 'array',
      labels: { singular: 'Line', plural: 'Lines' },
      admin: { description: 'The first one is large.' },
      fields: [{ name: 'text', type: 'text', required: true }],
    },
    {
      name: 'links',
      type: 'array',
      labels: { singular: 'Link', plural: 'Links' },
      fields: [
        { name: 'label', type: 'text', required: true },
        { name: 'note', type: 'text', admin: { description: 'The second line.' } },
        url({ required: true }),
      ],
    },
  ],
}
