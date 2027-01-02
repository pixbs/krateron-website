import config from '@payload-config'
import { getPayload } from 'payload'

import { fill } from '.'

const payload = await getPayload({ config })
const written = await fill(payload)
payload.logger.info(written.length ? `Filled: ${written.join(', ')}` : 'Nothing to fill.')
process.exit(0)
