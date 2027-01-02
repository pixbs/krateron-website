import type { GlobalConfig } from 'payload'

import { signedIn, signedInOrSite } from '@/access'
import { picture, url } from '@/fields/block'
import { revalidateGlobal } from '@/hooks/revalidate'
import { forAgents } from '@/mcp'

// The values every page shares. One document that saves directly.
export const Site: GlobalConfig = {
  slug: 'site',
  access: { read: signedInOrSite, readVersions: signedIn, update: signedIn },
  admin: { group: 'Content' },
  authorship: false,
  llmInstructions: forAgents(
    'Site',
    '',
    '- The links are the same rows in every language: add, remove or reorder them in English, and change only their words in the others.',
  ),
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      admin: { description: 'The name of the site, the same in every language.' },
    },
    {
      name: 'email',
      type: 'email',
      admin: {
        description:
          'Form messages go here. It is not shown on the site. Without it, no mail is sent.',
      },
    },
    {
      name: 'links',
      type: 'array',
      labels: { singular: 'Link', plural: 'Links' },
      admin: { description: 'On every page, beside the languages, for example the imprint.' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'label', type: 'text', localized: true, required: true },
            url({ required: true }),
          ],
        },
      ],
    },
    picture({
      name: 'share',
      description: 'The picture of a shared link for a page without its own, cut to 1200 by 630.',
    }),
  ],
  hooks: { afterChange: [revalidateGlobal] },
  versions: false,
}
