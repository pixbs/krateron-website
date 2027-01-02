'use client'

import { usePathname } from 'next/navigation'

import { Lost } from '@/ds/templates/Lost'
import { fromAddress, languages, toAddress } from '@/i18n/address'
import { useSpoken } from '@/i18n/Spoken'

// Whatever failed, this page needs nothing that may have failed with it but the frame's words.
export default function Failed({ retry }: { retry: () => void }) {
  const { language } = fromAddress(usePathname())
  const { name, words } = useSpoken()
  return (
    <>
      <title>{words.error.title}</title>
      <Lost
        home={toAddress(language ?? languages[0], '/')}
        name={name}
        onRetry={retry}
        words={words.error}
      />
    </>
  )
}
