import { type Language, languages } from './address'
import de from './de'
import en, { type Dictionary } from './en'
import es from './es'
import fr from './fr'
import id from './id'
import it from './it'
import ja from './ja'
import ko from './ko'
import pl from './pl'
import pt from './pt'
import ru from './ru'
import tr from './tr'
import uk from './uk'
import zhHans from './zh-hans'
import zhHant from './zh-hant'

export const code: Record<Language, Dictionary> = {
  en,
  de,
  fr,
  es,
  pt,
  it,
  pl,
  tr,
  id,
  uk,
  ru,
  ja,
  ko,
  'zh-hans': zhHans,
  'zh-hant': zhHant,
}

// The global Words read in one language: every word is a text, or empty where the code's own stands.
type Written = { [name: string]: unknown }

// The words of the code, each one replaced by what the admin holds for it in this language.
function over<T extends object>(words: T, written: unknown): T {
  return Object.fromEntries(
    Object.entries(words).map(([name, word]) => {
      const ours = (written as null | undefined | Written)?.[name]
      if (typeof word !== 'string') return [name, over(word as object, ours)]
      return [name, typeof ours === 'string' && ours.trim() ? ours : word]
    }),
  ) as T
}

// The words a visitor reads in a language.
export const wordsOf = (written: unknown, language: Language = languages[0]) =>
  over(code[language], written)
