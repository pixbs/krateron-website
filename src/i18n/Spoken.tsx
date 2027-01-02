'use client'

import { createContext, type ReactNode, useContext } from 'react'

import type { Dictionary } from './en'

type Said = { name: string; words: Pick<Dictionary, 'error' | 'lost'> }

const Spoken = createContext<null | Said>(null)

// The pages of a wrong address and of a failure are drawn in the browser, so the frame hands them the admin's words.
export const Speak = ({ children, name, words }: Said & { children: ReactNode }) => (
  <Spoken value={{ name, words }}>{children}</Spoken>
)

// The frame always hands them down, so the browser carries no other language's words.
export const useSpoken = () => useContext(Spoken)!
