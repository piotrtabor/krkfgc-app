import { randomUUID } from 'node:crypto'

/** A slug no other test uses, so tests never share rooms (0039). */
export const uniqueSlug = (prefix = 'test') => `${prefix}-${randomUUID().slice(0, 8)}`

/**
 * Reads Server-Sent Events from a feed response, one complete event at a
 * time. `next()` waits for the next event, or fails after `timeoutMs`.
 */
export function readEvents(response: Response) {
  const reader = response.body!.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  async function next(timeoutMs = 5000): Promise<{ event: string; data: unknown }> {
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
    const event = /^event: (.*)$/m.exec(raw)?.[1] ?? 'message'
    const data = JSON.parse(/^data: (.*)$/m.exec(raw)?.[1] ?? 'null')
    return { event, data }
  }

  return { next, close: () => reader.cancel() }
}
