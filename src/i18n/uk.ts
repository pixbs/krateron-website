import en, { type Dictionary } from './en'

const words: Dictionary = {
  languages: 'Мови',
  links: 'Правова інформація',
  skip: 'До змісту',
  form: {
    send: 'Надіслати',
    sending: 'Надсилаємо…',
    sentTitle: 'Надіслано',
    sent: 'Дякуємо.',
    missing: 'Заповни: {list}.',
    address: 'Адреса пошти неповна.',
    empty: 'Форма ще порожня. Досить одного поля.',
    limited: 'Забагато повідомлень звідси. Спробуй ще раз за годину.',
    failed: 'Не вдалося надіслати. Спробуй ще раз.',
    choose: 'Вибрати',
    required: 'Обов’язково',
    incomplete: 'Неповно',
  },
  lost: {
    title: 'Загублені в космосі',
    tab: 'Сторінку не знайдено: {name}',
    description: 'Такої сторінки немає.',
    text: 'Сторінки тут немає. Назад до [{name}].',
  },
  error: {
    title: 'Щось пішло не так',
    text: 'Не вдалося показати цю сторінку. Спробуй ще раз за мить.',
    retry: 'Спробувати ще раз',
  },
  draft: en.draft,
}

export default words
