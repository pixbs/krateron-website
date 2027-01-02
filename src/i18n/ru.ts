import en, { type Dictionary } from './en'

const words: Dictionary = {
  languages: 'Языки',
  links: 'Правовая информация',
  skip: 'К содержанию',
  form: {
    send: 'Отправить',
    sending: 'Отправляем…',
    sentTitle: 'Отправлено',
    sent: 'Спасибо.',
    missing: 'Заполни: {list}.',
    address: 'Адрес почты неполный.',
    empty: 'Форма ещё пустая. Достаточно одного поля.',
    limited: 'Слишком много сообщений отсюда. Попробуй ещё раз через час.',
    failed: 'Не удалось отправить. Попробуй ещё раз.',
    choose: 'Выбрать',
    required: 'Обязательно',
    incomplete: 'Неполно',
  },
  lost: {
    title: 'Затерянные в космосе',
    tab: 'Страница не найдена: {name}',
    description: 'Такой страницы нет.',
    text: 'Страницы здесь нет. Назад к [{name}].',
  },
  error: {
    title: 'Что-то пошло не так',
    text: 'Не удалось показать эту страницу. Попробуй ещё раз чуть позже.',
    retry: 'Попробовать ещё раз',
  },
  draft: en.draft,
}

export default words
