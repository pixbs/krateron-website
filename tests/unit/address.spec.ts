import { expect, it } from 'vitest'

import { chosen } from '@/i18n/address'

it('who asks for no language of the site, or for none at all, gets English', () => {
  for (const asked of ['EN-gb', 'nl', '*', '', null]) expect(chosen(asked), `${asked}`).toBe('en')
})
