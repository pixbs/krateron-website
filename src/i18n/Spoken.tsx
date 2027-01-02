'use client'

import { createContext, type ReactNode, useContext } from 'react'

import type { SiteLink } from '@/ds/molecules/Links'

import type { Dictionary } from './en'

type Said = {
  links: SiteLink[]
  name: string
  words: Pick<Dictionary, 'error' | 'languages' | 'links' | 'lost'>
}

const Spoken = createContext<null | Said>(null)

// The pages of a wrong address and of a failure are drawn in the browser, so the frame hands them the admin's words.
export const Speak = ({ children, links, name, words }: Said & { children: ReactNode }) => (
  <Spoken value={{ links, name, words }}>{children}</Spoken>
)

// The frame always hands them down, so the browser carries no other language's words.
export const useSpoken = () => useContext(Spoken)!
