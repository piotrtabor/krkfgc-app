// Run with `pnpm seed`.
import { getPayloadClient } from '@/lib/payload'

import { e2eMemberFromEnv, ensureMember, readSeedData, seed } from './seed'

const payload = await getPayloadClient()
const { file, data } = readSeedData()
const created = await seed(payload, data)

const e2eMember = e2eMemberFromEnv(process.env)
if (e2eMember && (await ensureMember(payload, e2eMember))) {
  created.push(`member ${e2eMember.email}`)
}

payload.logger.info(
  `Seed from ${file}: ${created.length ? `created ${created.join(', ')}` : 'nothing new'}`,
)
process.exit(0)
