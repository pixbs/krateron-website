import en, { type Dictionary } from './en'

const words: Dictionary = {
  languages: '语言',
  links: '法律信息',
  skip: '跳到正文',
  form: {
    send: '发送',
    sending: '发送中…',
    sentTitle: '已发送',
    sent: '谢谢。',
    missing: '请填写：{list}。',
    address: '邮箱地址不完整。',
    empty: '表单还是空的。填一项就行。',
    limited: '从这里发送的消息太多了。请一小时后再试。',
    failed: '没有发送成功。请再试一次。',
    choose: '请选择',
    required: '必填',
    incomplete: '不完整',
  },
  lost: {
    title: '迷失太空',
    tab: '页面不存在：{name}',
    description: '这个页面不存在。',
    text: '这里没有页面。回到[{name}]。',
  },
  error: {
    title: '出了点问题',
    text: '无法显示此页面。请稍后再试。',
    retry: '再试一次',
  },
  draft: en.draft,
}

export default words
