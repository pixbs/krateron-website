import type { Field, GlobalConfig } from 'payload'

import { signedIn, signedInOrSite } from '@/access'
import { revalidateGlobal } from '@/hooks/revalidate'
import en from '@/i18n/en'
import { forAgents } from '@/mcp'

// Where each word stands, for the one who changes it; a word the code adds later still says what it replaces.
const where: Record<string, string> = {
  languages: 'The list of languages, as a screen reader names it.',
  links: 'The links of Site, as a screen reader names them.',
  skip: 'The first link of a page, seen when moving with the keyboard.',
  form: 'Every form: its button, its answers and its faults.',
  'form.send': 'The button, for a form without words of its own.',
  'form.sending': 'The button while it sends.',
  'form.sentTitle': 'The heading after a form is sent.',
  'form.sent': 'The sentence after a form is sent, for a form without words of its own.',
  'form.missing': 'The fault when fields are empty; {list} names them.',
  'form.address': 'The fault when the email address is not complete.',
  'form.limited': 'The fault when too many messages come from one place.',
  'form.failed': 'The fault when a form is not sent.',
  'form.choose':
    'The first line of a list to choose from, and what stands over a slider nobody has moved.',
  'form.required': 'Beside a field that must be filled in.',
  'form.incomplete': 'Beside a field that is not complete.',
  lost: 'The page for a wrong address.',
  'lost.title': 'Its heading.',
  'lost.tab': 'The title of the tab; {name} becomes the name of the site.',
  'lost.description': 'What it says of itself to a machine that reads it.',
  'lost.text': 'The sentence under it; [{name}] becomes the link to the first page.',
  error: 'The page when a page fails.',
  'error.title': 'Its heading, and the title of the tab.',
  'error.text': 'The sentence under the heading.',
  'error.retry': 'The button that tries again.',
  draft: 'The line somebody signed in sees while looking at drafts.',
  'draft.text': 'The line itself.',
  'draft.leave': 'The link that leaves the drafts.',
}

const fieldsOf = (words: object, path: string[] = []): Field[] =>
  Object.entries(words).map(([name, word]): Field => {
    const at = [...path, name].join('.')
    return typeof word === 'string'
      ? {
          name,
          type: 'text',
          localized: true,
          admin: { description: [where[at], `Empty: “${word}”`].filter(Boolean).join(' ') },
        }
      : {
          name,
          type: 'group',
          admin: { description: where[at] },
          fields: fieldsOf(word, [...path, name]),
        }
  })

// Every word a visitor reads that no page holds. Each one left empty is the word of the code, in its language.
export const Words: GlobalConfig = {
  slug: 'words',
  access: { read: signedInOrSite, readVersions: signedIn, update: signedIn },
  admin: { group: 'Content' },
  authorship: false,
  llmInstructions: forAgents(
    'Words',
    '',
    '- Each description says where a word stands and quotes the English word of the code that stands there while it is empty.',
    '- Write a word only to change it, in the language written. A word with {list}, {name} or [{name}] keeps it.',
    '- An empty string gives a word back to the code.',
  ),
  fields: fieldsOf(en),
  hooks: { afterChange: [revalidateGlobal] },
  versions: false,
}
