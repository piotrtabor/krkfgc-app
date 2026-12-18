import { describe, expect, it } from 'vitest'

import { GET } from '@/app/(payload)/api/health/route'

describe('/api/health', () => {
  it('answers 200 when the database answers', async () => {
    const res = await GET()
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true })
  })
})
