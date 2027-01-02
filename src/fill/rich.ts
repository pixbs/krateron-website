import { randomBytes } from 'node:crypto'

// The nodes the editor keeps a text in.
export type Node = { type: string; version: number; [key: string]: unknown }

export const id = () => randomBytes(12).toString('hex')

export const box = { direction: null, format: '', indent: 0 } as const

export const plain = (text: string): Node => ({
  type: 'text',
  version: 1,
  detail: 0,
  format: 0,
  mode: 'normal',
  style: '',
  text,
})

export const link = (text: string, url: string): Node => ({
  ...box,
  type: 'link',
  version: 3,
  children: [plain(text)],
  fields: { linkType: 'custom', newTab: false, url },
  id: id(),
})

export const paragraph = (children: Node[]): Node => ({
  ...box,
  type: 'paragraph',
  version: 1,
  children,
  textFormat: 0,
  textStyle: '',
})

export const richText = (children: Node[]) => ({
  root: { ...box, type: 'root', version: 1, children },
})
