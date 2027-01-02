import type { Block } from 'payload'

import { anchor, heading, preview } from '@/fields/block'

// Any form of the form builder, under a heading and a text.
export const Form: Block = {
  slug: 'form',
  interfaceName: 'FormBlock',
  custom: { forAgents: 'A form of the collection forms, under a heading and a text.' },
  admin: preview('form'),
  fields: [
    heading,
    anchor,
    { name: 'text', type: 'textarea' },
    {
      name: 'form',
      type: 'relationship',
      relationTo: 'forms',
      required: true,
      admin: { description: 'The form whose fields are shown.' },
    },
  ],
}
