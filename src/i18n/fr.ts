import en, { type Dictionary } from './en'

const words: Dictionary = {
  languages: 'Langues',
  links: 'Informations légales',
  skip: 'Aller au contenu',
  form: {
    send: 'Envoyer',
    sending: 'Envoi…',
    sentTitle: 'Envoyé',
    sent: 'Merci.',
    missing: 'À remplir : {list}.',
    address: 'L’adresse mail n’est pas complète.',
    empty: 'Le formulaire est encore vide. Un seul champ suffit.',
    limited: 'Trop de messages d’ici. Réessaie dans une heure.',
    failed: 'L’envoi a échoué. Réessaie.',
    choose: 'Choisir',
    required: 'Obligatoire',
    incomplete: 'Incomplet',
  },
  lost: {
    title: 'À la dérive dans l’espace',
    tab: 'Page introuvable : {name}',
    description: 'Cette page n’existe pas.',
    text: 'Il n’y a pas de page ici. Retour à [{name}].',
  },
  error: {
    title: 'Un problème est survenu',
    text: 'Cette page n’a pas pu s’afficher. Réessaie dans un instant.',
    retry: 'Réessayer',
  },
  draft: en.draft,
}

export default words
