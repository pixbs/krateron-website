import en, { type Dictionary } from './en'

const words: Dictionary = {
  languages: '언어',
  links: '법적 고지',
  skip: '본문으로',
  form: {
    send: '보내기',
    sending: '보내는 중…',
    sentTitle: '보냈습니다',
    sent: '감사합니다.',
    missing: '입력해 주세요: {list}.',
    address: '이메일 주소가 완전하지 않습니다.',
    empty: '아직 아무것도 입력하지 않았습니다. 한 항목만 입력해도 됩니다.',
    limited: '이곳에서 보낸 메시지가 너무 많습니다. 한 시간 뒤에 다시 시도해 주세요.',
    failed: '보내지 못했습니다. 다시 시도해 주세요.',
    choose: '선택',
    required: '필수',
    incomplete: '입력이 부족합니다',
  },
  lost: {
    title: '우주 미아',
    tab: '없는 페이지: {name}',
    description: '이 페이지는 없다.',
    text: '여기에는 페이지가 없다. [{name}] 첫 화면으로 돌아가자.',
  },
  error: {
    title: '문제가 생겼습니다',
    text: '이 페이지를 표시하지 못했습니다. 잠시 뒤 다시 시도해 주세요.',
    retry: '다시 시도',
  },
  draft: en.draft,
}

export default words
