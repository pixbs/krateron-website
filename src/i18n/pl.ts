import en, { type Dictionary } from './en'

const words: Dictionary = {
  languages: 'Języki',
  links: 'Informacje prawne',
  skip: 'Przejdź do treści',
  form: {
    send: 'Wyślij',
    sending: 'Wysyłanie…',
    sentTitle: 'Wysłano',
    sent: 'Dziękujemy.',
    missing: 'Do wypełnienia: {list}.',
    address: 'Adres e-mail jest niepełny.',
    empty: 'Formularz jest jeszcze pusty. Wystarczy jedno pole.',
    limited: 'Za dużo wiadomości stąd. Spróbuj ponownie za godzinę.',
    failed: 'Nie udało się wysłać. Spróbuj ponownie.',
    choose: 'Wybierz',
    required: 'Wymagane',
    incomplete: 'Niepełne',
  },
  lost: {
    title: 'Zagubieni w kosmosie',
    tab: 'Nie ma takiej strony: {name}',
    description: 'Ta strona nie istnieje.',
    text: 'Tu nie ma żadnej strony. Wróć do [{name}].',
  },
  error: {
    title: 'Coś poszło nie tak',
    text: 'Nie udało się pokazać tej strony. Spróbuj ponownie za chwilę.',
    retry: 'Spróbuj ponownie',
  },
  draft: en.draft,
}

export default words
