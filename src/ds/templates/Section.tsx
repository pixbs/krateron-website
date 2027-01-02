import type { Language } from '@/i18n/address'
import type { Dictionary } from '@/i18n/en'
import type { Page } from '@/payload-types'

import { Form } from './Form'
import { Hero } from './Hero'
import { Text } from './Text'

// Draws a block of the admin with the template of its name.
export function Section(props: {
  language: Language
  // The name of the site.
  name: string
  section: NonNullable<Page['sections']>[number]
  title: string
  words: Dictionary
}) {
  const { language, name, section, title, words } = props
  switch (section.blockType) {
    case 'hero':
      return <Hero language={language} name={name} section={section} title={title} />
    case 'text':
      return <Text language={language} section={section} />
    case 'form':
      return <Form language={language} section={section} words={words.form} />
  }
}
