export type SseMessage = { event: string; data: unknown }

/**
 * Reads Server-Sent Events from text chunks as they arrive. Our feeds send
 * one `event:` and one JSON `data:` line per message (src/realtime/broadcast.ts);
 * `retry:` blocks carry no event and are skipped.
 */
export class SseParser {
  private buffer = ''

  push(chunk: string): SseMessage[] {
    this.buffer += chunk
    const blocks = this.buffer.split('\n\n')
    this.buffer = blocks.pop() ?? ''
    const messages: SseMessage[] = []
    for (const block of blocks) {
      let event = 'message'
      let data: string | null = null
      for (const line of block.split('\n')) {
        if (line.startsWith('event: ')) event = line.slice(7)
        else if (line.startsWith('data: ')) data = line.slice(6)
      }
      if (data !== null) messages.push({ event, data: JSON.parse(data) })
    }
    return messages
  }
}
