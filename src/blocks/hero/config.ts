import type { Block } from 'payload'

import { anchor, preview, url } from '@/fields/block'

// The first screen of a page: a name, what it is about, and the ways on, with a scene behind them.
export const Hero: Block = {
  slug: 'hero',
  interfaceName: 'HeroBlock',
  custom: {
    forAgents:
      'The first screen of a page: a large heading, one or more lines under it, links with a second line and a small picture each, and a scene that moves behind them. As the first section it fills the window; further down it is a band of its own. Without a heading it shows the title of the page. The shorter the heading, the larger its letters.',
  },
  admin: preview('hero'),
  fields: [
    {
      name: 'heading',
      type: 'text',
      admin: { description: 'In large capitals. Without it: the title of the page.' },
    },
    anchor,
    {
      name: 'lines',
      type: 'array',
      labels: { singular: 'Line', plural: 'Lines' },
      admin: { description: 'The first one is large, the last one quiet.' },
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
        {
          name: 'icon',
          type: 'select',
          defaultValue: 'none',
          // Drawn in src/ds/templates/HeroIcon.tsx.
          options: [
            { label: 'None', value: 'none' },
            { label: 'Phone', value: 'phone' },
            { label: 'Android', value: 'android' },
            { label: 'Star', value: 'star' },
          ],
        },
      ],
    },
    {
      name: 'scene',
      type: 'select',
      defaultValue: 'none',
      admin: { description: 'What moves behind the words.' },
      // Each has its file in src/scenes.
      options: [
        { label: 'None', value: 'none' },
        { label: 'Planet', value: 'planet' },
      ],
    },
  ],
}
