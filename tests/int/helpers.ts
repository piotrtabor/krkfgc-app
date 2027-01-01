import config from '@payload-config'
import { REST_DELETE, REST_GET, REST_PATCH, REST_POST } from '@payloadcms/next/routes'
import { randomUUID } from 'node:crypto'

import { type Actor, toActor } from '@/access/actor'
import { type LinkRequest, makePasswordLink } from '@/access/passwordLink'
import { getPayloadClient } from '@/lib/payload'
import { grayPng } from '@/seed/grayPng'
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
  const actor: Actor = toActor(user)
  return { user, email, password, token: token!, actor }
}

/** The token at the end of a password link that `admin` makes for a member. */
export async function passwordLinkToken(
  admin: Actor,
  userId: number,
  kind: LinkRequest['kind'] = 'reset',
) {
  const result = await makePasswordLink(admin, { userId, kind })
  if (!result.ok) throw new Error(`No link: ${result.error}`)
  return result.url.split('/').at(-1)!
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
 * Sends a request to Payload's REST API (`/api/...`), handled in this process
 * by the same handlers the app's route uses. Each request gets its own
 * client IP unless one is given, because the login limit counts per IP (0057).
 */
async function send(
  method: keyof typeof handlers,
  path: string,
  { token, ip, body, json }: { token?: string; ip?: string; body?: BodyInit; json?: boolean },
) {
  const headers = new Headers({ 'x-forwarded-for': ip ?? uniqueIp() })
  if (json) headers.set('content-type', 'application/json')
  if (token) headers.set('authorization', `JWT ${token}`)
  const request = new Request(`http://localhost:3000/api${path}`, { method, headers, body })
  const slug = path.split('?')[0].split('/').filter(Boolean)
  return handlers[method](request, { params: Promise.resolve({ slug }) })
}

/** A JSON request to Payload's REST API, as `/admin` and curl send them. */
export async function rest(
  method: keyof typeof handlers,
  path: string,
  { token, body, ip }: { token?: string; body?: unknown; ip?: string } = {},
) {
  const response = await send(method, path, {
    token,
    ip,
    json: true,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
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
 * multipart, with the other fields as JSON in `_payload`. `PATCH` replaces
 * an item's file.
 */
export async function restUpload(
  path: string,
  {
    token,
    file,
    data = {},
    method = 'POST',
  }: {
    token?: string
    file: { name: string; type: string; bytes: Uint8Array }
    data?: object
    method?: 'POST' | 'PATCH'
  },
) {
  const form = new FormData()
  form.set('file', new Blob([file.bytes], { type: file.type }), file.name)
  form.set('_payload', JSON.stringify(data))
  const response = await send(method, path, { token, body: form })
  return { status: response.status, headers: response.headers, body: await response.json() }
}

/** A `GET` to Payload's REST API that returns the raw response, for files. */
export const restRaw = (path: string) => send('GET', path, {})

/** A small PNG uploaded to a library collection, by default under a name no other test uses. */
export async function uploadImage(
  collection: 'logos' | 'marquee-images' | 'box-images' | 'game-screenshots',
  token: string,
  name = `Image ${randomUUID().slice(0, 8)}`,
) {
  const response = await restUpload(`/${collection}`, {
    token,
    // A unique file name: parallel uploads of one name race on Payload's
    // unique `filename` before it renames either.
    file: { name: `image-${randomUUID()}.png`, type: 'image/png', bytes: grayPng(12, 14) },
    data: { name },
  })
  if (response.status !== 201)
    throw new Error(`Upload failed: ${response.status} ${JSON.stringify(response.body)}`)
  return response.body.doc as { id: number; url: string; filename: string; updatedAt: string }
}

/** A game no other test uses, with its own screenshot unless one is given. */
export async function createGame(token: string, { screenshot }: { screenshot?: number } = {}) {
  const payload = await getPayloadClient()
  const suffix = randomUUID().slice(0, 6)
  return payload.create({
    collection: 'games',
    data: {
      name: `Game ${suffix}`,
      shortCode: `g-${suffix}`,
      screenshot: screenshot ?? (await uploadImage('game-screenshots', token)).id,
      hudLayout: { playersTop: 0, playersGap: 400, titleTop: 0, logoTop: 922 },
    },
  })
}
