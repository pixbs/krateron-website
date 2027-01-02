import en, { type Dictionary } from './en'

const words: Dictionary = {
  languages: 'Idiomas',
  links: 'Información legal',
  skip: 'Ir al contenido',
  form: {
    send: 'Enviar',
    sending: 'Enviando…',
    sentTitle: 'Enviado',
    sent: 'Gracias.',
    missing: 'Falta por rellenar: {list}.',
    address: 'La dirección de correo no está completa.',
    empty: 'El formulario aún está vacío. Basta con un campo.',
    limited: 'Demasiados mensajes desde aquí. Inténtalo otra vez en una hora.',
    failed: 'No se ha enviado. Inténtalo otra vez.',
    choose: 'Elegir',
    required: 'Obligatorio',
    incomplete: 'Incompleto',
  },
  lost: {
    title: 'A la deriva en el espacio',
    tab: 'Página no encontrada: {name}',
    description: 'Esta página no existe.',
    text: 'Aquí no hay ninguna página. Volver a [{name}].',
  },
  error: {
    title: 'Algo ha salido mal',
    text: 'No se ha podido mostrar esta página. Inténtalo otra vez en un momento.',
    retry: 'Intentar otra vez',
  },
  draft: en.draft,
}

export default words
