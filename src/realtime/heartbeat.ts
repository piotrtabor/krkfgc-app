/**
 * How often a feed sends `ping`. The client watchdog waits 2.5× this before
 * it gives up on a silent feed (0015). Shared by the server and the browser.
 */
export const HEARTBEAT_MS = 15_000
