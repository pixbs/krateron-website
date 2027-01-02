import type { Field, GroupField, TextFieldSingleValidation } from 'payload'
import { text } from 'payload/shared'

import { picture, url } from '@/fields/block'

// What search engines and shared links read, beside the title, the description and the picture of a page.

type Filled = { kind?: null | string; price?: null | number }

const isProduct = (_: unknown, { kind }: Filled) => kind === 'app' || kind === 'game'
const isGame = (_: unknown, { kind }: Filled) => kind === 'game'
const isSold = (data: unknown, filled: Filled) =>
  isProduct(data, filled) && typeof filled.price === 'number'

// The categories Google reads: https://developers.google.com/search/docs/appearance/structured-data/software-app
const categories = [
  'Game',
  'SocialNetworking',
  'Travel',
  'Shopping',
  'Sports',
  'Lifestyle',
  'Business',
  'Design',
  'Developer',
  'Driver',
  'Educational',
  'Health',
  'Finance',
  'Security',
  'Browser',
  'Communication',
  'DesktopEnhancement',
  'Entertainment',
  'Multimedia',
  'Home',
  'Utilities',
  'Reference',
].map((name) => ({
  label: name.replace(/(?<=[a-z])(?=[A-Z])/g, ' '),
  value: `${name}Application`,
}))

const currency: TextFieldSingleValidation = (value, options) =>
  value && !/^[A-Z]{3}$/.test(value)
    ? 'Three capital letters, such as EUR.'
    : text(value, { ...options, required: isSold(null, options.siblingData as Filled) })

// What a page is about, in the words of schema.org. The values of its selects are names of schema.org.
export const structured: GroupField = {
  name: 'structured',
  type: 'group',
  label: 'Structured data',
  admin: {
    description:
      'What search engines are told of the thing this page is about. Filled on one page, as a rule the first.',
  },
  fields: [
    {
      name: 'kind',
      type: 'select',
      defaultValue: 'website',
      options: [
        { label: 'The website itself', value: 'website' },
        { label: 'An app', value: 'app' },
        { label: 'A game', value: 'game' },
      ],
    },
    {
      name: 'name',
      type: 'text',
      admin: {
        condition: isProduct,
        description: 'The same in every language. Without it: the name of the site.',
      },
    },
    {
      name: 'about',
      type: 'textarea',
      localized: true,
      admin: {
        description:
          'What it is, in one or two sentences. Without it: the description of the page.',
      },
    },
    {
      name: 'genre',
      type: 'text',
      localized: true,
      admin: { condition: isProduct, description: 'For example: Turn-based strategy.' },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'runs',
          type: 'select',
          label: 'Runs',
          options: [
            { label: 'On a phone or tablet', value: 'MobileApplication' },
            { label: 'In a browser', value: 'WebApplication' },
            { label: 'Elsewhere', value: 'SoftwareApplication' },
          ],
          admin: { condition: isProduct },
        },
        {
          name: 'category',
          type: 'select',
          options: categories,
          admin: { condition: isProduct },
        },
      ],
    },
    {
      name: 'systems',
      type: 'text',
      hasMany: true,
      admin: { condition: isProduct, description: 'What it runs on, for example iOS.' },
    },
    {
      name: 'platforms',
      type: 'text',
      hasMany: true,
      admin: { condition: isGame, description: 'The devices it is played on, for example iPhone.' },
    },
    {
      name: 'playMode',
      type: 'select',
      hasMany: true,
      options: [
        { label: 'Alone', value: 'SinglePlayer' },
        { label: 'Against others', value: 'MultiPlayer' },
        { label: 'Together', value: 'CoOp' },
      ],
      admin: { condition: isGame },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'price',
          type: 'number',
          min: 0,
          admin: { condition: isProduct, description: '0 is free. Empty: no offer is named.' },
        },
        {
          name: 'currency',
          type: 'text',
          validate: currency,
          admin: { condition: isSold, description: 'Three letters, such as EUR.' },
        },
      ],
    },
    {
      name: 'author',
      type: 'group',
      admin: { description: 'Who makes it. Without a name, nobody is named.' },
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'kind',
              type: 'select',
              defaultValue: 'Person',
              options: [
                { label: 'A person', value: 'Person' },
                { label: 'A company or group', value: 'Organization' },
              ],
            },
            { name: 'name', type: 'text' },
            url({ description: 'Their own website.' }),
          ],
        },
      ],
    },
  ],
}

// What Site holds for every page.
export const siteSeo: Field[] = [
  picture({
    name: 'share',
    description: 'The picture of a shared link for a page without its own, cut to 1200 by 630.',
  }),
  picture({
    name: 'icon',
    description: 'In the tab and in search results: a square PNG, 192 by 192.',
  }),
  picture({
    name: 'touchIcon',
    description: 'On the home screen of a phone: a square PNG without transparency, 180 by 180.',
  }),
  {
    name: 'sitemap',
    type: 'array',
    labels: { singular: 'Address', plural: 'Further addresses in the sitemap' },
    admin: {
      description:
        'What this site has beside its pages, for example an app at /app/. Pages are in the sitemap by themselves.',
    },
    fields: [
      {
        name: 'url',
        type: 'text',
        label: 'Address',
        required: true,
        // A sitemap may name addresses of its own site only.
        validate: (value: null | string | undefined) =>
          /^\/(?!\/)/.test(value ?? '') || 'An address of this site, which starts with /.',
      },
    ],
  },
]
