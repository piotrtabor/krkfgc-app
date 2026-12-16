import config from '@payload-config'
import { REST_DELETE, REST_GET, REST_PATCH, REST_POST } from '@payloadcms/next/routes'
import { randomUUID } from 'node:crypto'

import type { Actor } from '@/access/actor'
import { getPayloadClient } from '@/lib/payload'
import type { User } from '@/payload-types'

/** A slug no other test uses, so tests never share rooms (0039). */
export const uniqueSlug = (prefix = 'test') => `${prefix}-${randomUUID().slice(0, 8)}`

let lastIp = 0
/**
 * A client IP no other test uses, because the login limit counts per IP
 * and lives as long as the test process (0057).
 */
export const uniqueIp = () => {
  lastIp += 1
  return `10.${(lastIp >> 16) & 255}.${(lastIp >> 8) & 255}.${lastIp & 255}`
}

/**
 * A new account of its own, signed in. `actor` is what room commands get
 * from the signed-in member; `token` signs REST requests.
 */
export async function createMember({ role = 'member' }: { role?: User['role'] } = {}) {
  const payload = await getPayloadClient()
  const email = `member-${randomUUID().slice(0, 8)}@example.com`
  const password = 'test-password'
  const user = await payload.create({
    collection: 'users',
    data: { email, password, displayName: `Member ${email.slice(7, 11)}`, role },
  })
  const { token } = await payload.login({
    collection: 'users',
    data: { email, password },
    req: { headers: new Headers({ 'x-forwarded-for': uniqueIp() }) },
  })
  const actor: Actor = { userId: user.id, displayName: user.displayName }
  return { user, email, password, token: token!, actor }
}

/**
 * Empties the users collection straight in the database: Payload's own
 * delete runs the hook that keeps one admin, so it would refuse.
 */
export async function deleteAllUsers() {
  const payload = await getPayloadClient()
  await payload.db.deleteMany({ collection: 'users', where: {} })
}

const handlers = {
  GET: REST_GET(config),
  POST: REST_POST(config),
  PATCH: REST_PATCH(config),
  DELETE: REST_DELETE(config),
}

/**
 * A request to Payload's REST API (`/api/...`), handled in this process by
 * the same handlers the app's route uses.
 */
export async function rest(
  method: keyof typeof handlers,
  path: string,
  { token, body, ip }: { token?: string; body?: unknown; ip?: string } = {},
) {
  const headers = new Headers({ 'content-type': 'application/json' })
  if (token) headers.set('authorization', `JWT ${token}`)
  headers.set('x-forwarded-for', ip ?? uniqueIp())
  const request = new Request(`http://localhost:3000/api${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const slug = path.split('?')[0].split('/').filter(Boolean)
  const response = await handlers[method](request, { params: Promise.resolve({ slug }) })
  return { status: response.status, headers: response.headers, body: await response.json() }
}

/** `POST /api/users/login`: the path the /admin login screen and curl use. */
export const restLogin = (email: string, password: string, ip: string) =>
  rest('POST', '/users/login', { body: { email, password }, ip })

/**
 * A login through the Local API, as our /login page does. Returns 200, or
 * the status of the error Payload threw.
 */
export async function localLogin(email: string, password: string, ip: string) {
  const payload = await getPayloadClient()
  try {
    await payload.login({
      collection: 'users',
      data: { email, password },
      req: { headers: new Headers({ 'x-forwarded-for': ip }) },
    })
    return 200
  } catch (error) {
    return (error as { status?: number }).status
  }
}

/**
 * Reads Server-Sent Events from a feed response, one complete event at a
 * time. `next()` waits for the next event, or fails after `timeoutMs`.
 */
export function readEvents(response: Response) {
  const reader = response.body!.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  async function next(timeoutMs = 5000): Promise<{ event: string; data: unknown; retry?: number }> {
    const deadline = Date.now() + timeoutMs
    while (!buffer.includes('\n\n')) {
      const remaining = deadline - Date.now()
      if (remaining <= 0) throw new Error('No SSE event arrived in time')
      const chunk = await Promise.race([
        reader.read(),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('No SSE event arrived in time')), remaining),
        ),
      ])
      if (chunk.done) throw new Error('The feed closed')
      buffer += decoder.decode(chunk.value, { stream: true })
    }
    const end = buffer.indexOf('\n\n')
    const raw = buffer.slice(0, end)
    buffer = buffer.slice(end + 2)
    // Like a browser: a block without data (only `retry:`) fires no event.
    if (!/^data: /m.test(raw)) return next(Math.max(0, deadline - Date.now()))
    const event = /^event: (.*)$/m.exec(raw)?.[1] ?? 'message'
    const data = JSON.parse(/^data: (.*)$/m.exec(raw)?.[1] ?? 'null')
    const retry = /^retry: (\d+)$/m.exec(raw)?.[1]
    return retry ? { event, data, retry: Number(retry) } : { event, data }
  }

  return { next, close: () => reader.cancel() }
}

/**
 * A file upload to Payload's REST API, as the `/admin` form sends it:
 * multipart, with the other fields as JSON in `_payload`.
 */
export async function restUpload(
  path: string,
  {
    token,
    file,
    data = {},
  }: { token?: string; file: { name: string; type: string; bytes: Uint8Array }; data?: object },
) {
  const form = new FormData()
  form.set('file', new Blob([file.bytes], { type: file.type }), file.name)
  form.set('_payload', JSON.stringify(data))
  const headers = new Headers({ 'x-forwarded-for': uniqueIp() })
  if (token) headers.set('authorization', `JWT ${token}`)
  const request = new Request(`http://localhost:3000/api${path}`, {
    method: 'POST',
    headers,
    body: form,
  })
  const slug = path.split('?')[0].split('/').filter(Boolean)
  const response = await handlers.POST(request, { params: Promise.resolve({ slug }) })
  return { status: response.status, headers: response.headers, body: await response.json() }
}

/** A `GET` to Payload's REST API that returns the raw response, for files. */
export async function restRaw(path: string) {
  const request = new Request(`http://localhost:3000/api${path}`, {
    headers: new Headers({ 'x-forwarded-for': uniqueIp() }),
  })
  const slug = path.split('?')[0].split('/').filter(Boolean)
  return handlers.GET(request, { params: Promise.resolve({ slug }) })
}
