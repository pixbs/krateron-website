'use client'

import { usePathname } from 'next/navigation'

import { Lost } from '@/ds/templates/Lost'
import { fromAddress, languages } from '@/i18n/address'
import { useSpoken } from '@/i18n/Spoken'
import { lostTitle } from '@/seo/head'

// Next.js names no address to the page of a 404 it draws in the browser, so the address is read there.
export function Astray() {
  const { language } = fromAddress(usePathname())
  const { links, name, words } = useSpoken()
  return (
    <>
      <title>{lostTitle(words.lost, name)}</title>
      <Lost
        labels={words}
        language={language ?? languages[0]}
        links={links}
        name={name}
        words={words.lost}
      />
    </>
  )
}
