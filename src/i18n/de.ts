import en, { type Dictionary } from './en'

const words: Dictionary = {
  languages: 'Sprachen',
  links: 'Rechtliches',
  skip: 'Zum Inhalt',
  form: {
    send: 'Senden',
    sending: 'Wird gesendet …',
    sentTitle: 'Gesendet',
    sent: 'Danke.',
    missing: 'Bitte ausfüllen: {list}.',
    address: 'Die Mailadresse ist nicht vollständig.',
    empty: 'Das Formular ist noch leer. Ein Feld genügt.',
    limited: 'Zu viele Nachrichten von hier. Versuch es in einer Stunde noch einmal.',
    failed: 'Das wurde nicht gesendet. Versuch es noch einmal.',
    choose: 'Auswählen',
    required: 'Pflichtfeld',
    incomplete: 'Nicht vollständig',
  },
  lost: {
    title: 'Verloren im All',
    tab: 'Seite nicht gefunden: {name}',
    description: 'Diese Seite gibt es nicht.',
    text: 'Hier ist keine Seite. Zurück zu [{name}].',
  },
  error: {
    title: 'Etwas ging schief',
    text: 'Diese Seite konnte nicht gezeigt werden. Versuch es gleich noch einmal.',
    retry: 'Noch einmal',
  },
  draft: en.draft,
}

export default words
