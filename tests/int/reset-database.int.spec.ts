import { expect, inject, it } from 'vitest'

import { getPayloadClient } from '@/lib/payload'

import { testDatabaseName } from './reset-database'

it('resets only a database whose name ends in _test', () => {
  expect(testDatabaseName('postgres://krkfgc:krkfgc@localhost:5433/krkfgc_test')).toBe(
    'krkfgc_test',
  )
  expect(() => testDatabaseName('postgres://krkfgc:krkfgc@localhost:5433/krkfgc')).toThrow(
    /krkfgc/,
  )
  expect(() => testDatabaseName('postgres://localhost:5433/')).toThrow()
})

it('starts every run with no rooms left over from earlier runs', async () => {
  const payload = await getPayloadClient()
  const leftovers = await payload.count({
    collection: 'rooms',
    where: { createdAt: { less_than: inject('runStartedAt') } },
    overrideAccess: true,
  })
  expect(leftovers.totalDocs).toBe(0)
})
