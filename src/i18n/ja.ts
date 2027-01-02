import en, { type Dictionary } from './en'

const words: Dictionary = {
  languages: '言語',
  links: '法的情報',
  skip: '本文へ',
  form: {
    send: '送信',
    sending: '送信中…',
    sentTitle: '送信しました',
    sent: 'ありがとうございました。',
    missing: '未入力の項目：{list}',
    address: 'メールアドレスが正しくありません。',
    empty: 'まだ何も入力されていません。1項目だけでもかまいません。',
    limited: '送信が多すぎます。1時間後にもう一度お試しください。',
    failed: '送信できませんでした。もう一度お試しください。',
    choose: '選んでください',
    required: '必須',
    incomplete: '入力が足りません',
  },
  lost: {
    title: '宇宙で迷子',
    tab: 'ページが見つかりません：{name}',
    description: 'このページは存在しません。',
    text: 'ここにページはありません。[{name}]に戻る。',
  },
  error: {
    title: '問題が起きました',
    text: 'このページを表示できませんでした。少し待ってからもう一度お試しください。',
    retry: 'もう一度試す',
  },
  draft: en.draft,
}

export default words
