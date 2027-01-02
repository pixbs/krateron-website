import type { ComponentProps } from 'react'

import { toAddress } from '@/i18n/address'

import { Links } from '../molecules/Links'

// The name of the site, which leads to its first page, and the links of the site.
export const Header = ({ name, ...links }: ComponentProps<typeof Links> & { name: string }) => (
  <header className="header">
    <a href={toAddress(links.language, '/')} translate="no">
      {name}
    </a>
    <Links {...links} />
  </header>
)
