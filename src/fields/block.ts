import type { Block, Field, UploadField } from 'payload'

import { address } from './address'

// What the blocks of a page share.

// The picture of the block in the drawer of the admin.
export const preview = (slug: string): Block['admin'] => ({
  images: { thumbnail: `/blocks/${slug}.webp` },
})

export const heading: Field = { name: 'heading', type: 'text' }

export const anchor: Field = {
  name: 'anchor',
  type: 'text',
  admin: { description: 'Its name in a link: “work” is reached by /#work.' },
  validate: (value: null | string | undefined) =>
    !value || /^[a-z][a-z\d-]*$/.test(value) || 'Small letters, numbers and hyphens.',
}

export const url = ({
  description = 'A page of this site starts with /, without a language.',
  required = false,
}: { description?: string; required?: boolean } = {}): Field => ({
  name: 'url',
  type: 'text',
  label: 'Address',
  required,
  validate: address,
  admin: { description },
})

export const picture = ({
  description,
  name = 'picture',
  required = false,
}: { description?: string; name?: string; required?: boolean } = {}): UploadField => ({
  name,
  type: 'upload',
  relationTo: 'media',
  required,
  admin: { description },
})
