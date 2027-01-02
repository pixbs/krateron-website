import en, { type Dictionary } from './en'

const words: Dictionary = {
  languages: 'Lingue',
  links: 'Informazioni legali',
  skip: 'Vai al contenuto',
  form: {
    send: 'Invia',
    sending: 'Invio…',
    sentTitle: 'Inviato',
    sent: 'Grazie.',
    missing: 'Da compilare: {list}.',
    address: 'L’indirizzo mail non è completo.',
    empty: 'Il modulo è ancora vuoto. Basta un campo.',
    limited: 'Troppi messaggi da qui. Riprova tra un’ora.',
    failed: 'L’invio non è riuscito. Riprova.',
    choose: 'Scegli',
    required: 'Obbligatorio',
    incomplete: 'Incompleto',
  },
  lost: {
    title: 'Alla deriva nello spazio',
    tab: 'Pagina non trovata: {name}',
    description: 'Questa pagina non esiste.',
    text: "Qui non c'è nessuna pagina. Torna a [{name}].",
  },
  error: {
    title: 'Qualcosa è andato storto',
    text: 'Non è stato possibile mostrare questa pagina. Riprova tra un momento.',
    retry: 'Riprova',
  },
  draft: en.draft,
}

export default words
