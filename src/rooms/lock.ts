/** The last queued save per room; it settles when the room is free again. */
const tails = new Map<string, Promise<unknown>>()

/**
 * Runs `work` after every earlier save to the same room has finished (0035).
 * Payload's `update` writes the whole document it read, so two saves that
 * read the room at once would undo each other. Rooms don't wait for each
 * other. It holds only within one process, which is how the app runs.
 */
export function withRoomLock<T>(slug: string, work: () => Promise<T>): Promise<T> {
  const previous = tails.get(slug) ?? Promise.resolve()
  const run = previous.then(work)
  const tail = run.catch(() => {})
  tails.set(slug, tail)
  // Forget a room once its queue is empty, so the map doesn't grow.
  void tail.then(() => {
    if (tails.get(slug) === tail) tails.delete(slug)
  })
  return run
}
