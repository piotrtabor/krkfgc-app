/**
 * The uptime monitor reads only the status code (0026). A hung database must
 * still answer within the timeout, or the monitor would wait and may count it
 * as up. The route is public, so the error is logged, never sent (0031).
 */
export async function healthResponse(probe: () => Promise<unknown>, timeoutMs: number) {
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error(`health probe timed out after ${timeoutMs} ms`)),
      timeoutMs,
    )
  })
  try {
    await Promise.race([probe(), timeout])
    return json(200, { ok: true })
  } catch (error) {
    console.error('Health check failed:', error)
    return json(503, { ok: false })
  } finally {
    clearTimeout(timer)
  }
}

function json(status: number, body: { ok: boolean }) {
  return Response.json(body, { status, headers: { 'cache-control': 'no-store' } })
}
