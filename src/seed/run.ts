// Run with `pnpm seed`.
import { getPayloadClient } from '@/lib/payload'

import { e2eAdminFromEnv, e2eMemberFromEnv, ensureMember, readSeedData, seed } from './seed'

const payload = await getPayloadClient()
const { file, data } = readSeedData()
const created = await seed(payload, data)

// The admin first: on an empty database the first account becomes one (0056),
// and the e2e member must stay a plain member.
for (const account of [e2eAdminFromEnv(process.env), e2eMemberFromEnv(process.env)]) {
  if (account && (await ensureMember(payload, account))) {
    created.push(`${account.role ?? 'member'} ${account.email}`)
  }
}

payload.logger.info(
  `Seed from ${file}: ${created.length ? `created ${created.join(', ')}` : 'nothing new'}`,
)
process.exit(0)
