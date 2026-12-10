// Run with `pnpm seed`.
import { getPayloadClient } from '@/lib/payload'

import { readSeedData, seed } from './seed'

const payload = await getPayloadClient()
const { file, data } = readSeedData()
const created = await seed(payload, data)
payload.logger.info(
  `Seed from ${file}: ${created.length ? `created ${created.join(', ')}` : 'nothing new'}`,
)
process.exit(0)
