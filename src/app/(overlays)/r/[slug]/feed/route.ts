import { clientIp } from '@/limits'
import { openRoomFeed } from '@/realtime/broadcast'

export const dynamic = 'force-dynamic'

// The public overlay feed (0031, 0040). A one-line adapter.
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const ip = clientIp(request.headers)
  return openRoomFeed({ slug, audience: 'overlay', ip, signal: request.signal })
}
