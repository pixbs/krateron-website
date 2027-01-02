import en, { type Dictionary } from './en'

const words: Dictionary = {
  languages: 'Idiomas',
  links: 'Informações legais',
  skip: 'Ir para o conteúdo',
  form: {
    send: 'Enviar',
    sending: 'Enviando…',
    sentTitle: 'Enviado',
    sent: 'Obrigado.',
    missing: 'Falta preencher: {list}.',
    address: 'O endereço de e-mail não está completo.',
    empty: 'O formulário ainda está vazio. Basta um campo.',
    limited: 'Mensagens demais daqui. Tente de novo em uma hora.',
    failed: 'Não foi enviado. Tente de novo.',
    choose: 'Escolher',
    required: 'Obrigatório',
    incomplete: 'Incompleto',
  },
  lost: {
    title: 'À deriva no espaço',
    tab: 'Página não encontrada: {name}',
    description: 'Esta página não existe.',
    text: 'Não há nenhuma página aqui. Voltar para [{name}].',
  },
  error: {
    title: 'Algo deu errado',
    text: 'Não foi possível mostrar esta página. Tente de novo em instantes.',
    retry: 'Tentar de novo',
  },
  draft: en.draft,
}

export default words
