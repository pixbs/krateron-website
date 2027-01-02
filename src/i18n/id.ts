import en, { type Dictionary } from './en'

const words: Dictionary = {
  languages: 'Bahasa',
  links: 'Informasi hukum',
  skip: 'Langsung ke isi',
  form: {
    send: 'Kirim',
    sending: 'Mengirim…',
    sentTitle: 'Terkirim',
    sent: 'Terima kasih.',
    missing: 'Harap isi: {list}.',
    address: 'Alamat email belum lengkap.',
    empty: 'Formulir masih kosong. Satu kolom saja sudah cukup.',
    limited: 'Terlalu banyak pesan dari sini. Coba lagi satu jam lagi.',
    failed: 'Tidak terkirim. Coba lagi.',
    choose: 'Pilih',
    required: 'Wajib',
    incomplete: 'Belum lengkap',
  },
  lost: {
    title: 'Tersesat di luar angkasa',
    tab: 'Halaman tidak ada: {name}',
    description: 'Halaman ini tidak ada.',
    text: 'Tidak ada halaman di sini. Kembali ke [{name}].',
  },
  error: {
    title: 'Ada yang salah',
    text: 'Halaman ini tidak bisa ditampilkan. Coba lagi sebentar lagi.',
    retry: 'Coba lagi',
  },
  draft: en.draft,
}

export default words
