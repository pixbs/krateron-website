import en, { type Dictionary } from './en'

const words: Dictionary = {
  languages: '語言',
  links: '法律資訊',
  skip: '跳到正文',
  form: {
    send: '送出',
    sending: '傳送中…',
    sentTitle: '已送出',
    sent: '謝謝。',
    missing: '請填寫：{list}。',
    address: '電子郵件地址不完整。',
    empty: '表單還是空的。填一項就行。',
    limited: '從這裡送出的訊息太多了。請一小時後再試。',
    failed: '沒有送出成功。請再試一次。',
    choose: '請選擇',
    required: '必填',
    incomplete: '不完整',
  },
  lost: {
    title: '在太空中迷路了',
    tab: '找不到頁面：{name}',
    description: '這個頁面不存在。',
    text: '這裡沒有頁面。回到[{name}]。',
  },
  error: {
    title: '出了點問題',
    text: '無法顯示此頁面。請稍後再試。',
    retry: '再試一次',
  },
  draft: en.draft,
}

export default words
