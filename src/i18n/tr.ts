import en, { type Dictionary } from './en'

const words: Dictionary = {
  languages: 'Diller',
  links: 'Yasal bilgiler',
  skip: 'İçeriğe geç',
  form: {
    send: 'Gönder',
    sending: 'Gönderiliyor…',
    sentTitle: 'Gönderildi',
    sent: 'Teşekkürler.',
    missing: 'Doldurulacak: {list}.',
    address: 'E-posta adresi eksik.',
    empty: 'Form hâlâ boş. Bir alan yeter.',
    limited: 'Buradan çok fazla mesaj geldi. Bir saat sonra yeniden dene.',
    failed: 'Gönderilemedi. Yeniden dene.',
    choose: 'Seç',
    required: 'Zorunlu',
    incomplete: 'Eksik',
  },
  lost: {
    title: 'Uzayda kayboldun',
    tab: 'Böyle bir sayfa yok: {name}',
    description: 'Böyle bir sayfa yok.',
    text: 'Burada sayfa yok. [{name}] ana sayfasına dön.',
  },
  error: {
    title: 'Bir şeyler ters gitti',
    text: 'Bu sayfa gösterilemedi. Birazdan yeniden dene.',
    retry: 'Yeniden dene',
  },
  draft: en.draft,
}

export default words
