import type { Language } from '@/i18n/address'
import type { Form, FormBlock } from '@/payload-types'

import { paragraph, plain, richText } from './rich'
import { breaks, read } from './words'

type Question = {
  name: string
  type: 'long' | 'one' | 'several' | 'step'
  text: string
  help?: string
  choices?: Record<string, string>
}
type Survey = { title: string; welcome: string[]; thanks: string[]; questions: Question[] }

const all: Record<Language, Survey> = JSON.parse(read('words/survey.json'))

const kinds = { long: 'textarea', one: 'radio', several: 'checkboxes', step: 'range' } as const

// What an answer is kept as, the same in every language: the English choice in small letters.
const valueOf = (at: number, choice: string) => all.en.questions[at].choices![choice].toLowerCase()

// The questionnaire as a form: nobody is asked for a name, and nothing has to be answered.
export const surveyForm = (language: Language) => {
  const { questions, thanks } = all[language]
  return {
    title: all.en.title,
    anonymous: true,
    keepDays: 365,
    confirmationMessage: richText(
      thanks.map((text) => paragraph([plain(text)])),
    ) as Form['confirmationMessage'],
    fields: questions.map(({ choices, help, name, text, type }, at) => ({
      blockType: kinds[type],
      name,
      label: text,
      help,
      required: false,
      ...(choices && {
        options: Object.entries(choices).map(([choice, label]) => ({
          label,
          value: valueOf(at, choice),
        })),
      }),
    })) as Form['fields'],
  }
}

// The page of the form, which only its address leads to.
export const surveyPage = (language: Language, form: Form['id']) => {
  const { title, welcome } = all[language]
  const section: FormBlock = { blockType: 'form', form, text: welcome.join('\n') }
  return {
    // `~` is where a heading may break, as in the other words.
    title: title.replaceAll('~', breaks(language)),
    searchTitle: title.replaceAll('~', ''),
    description: welcome[0],
    hidden: true,
    sections: [section],
  }
}
