import { currentMember } from '@/access/member'
import { clientIp } from '@/limits'
import { openRoomFeed } from '@/realtime/broadcast'

export const dynamic = 'force-dynamic'

// The members-only dashboard feed (0031, 0040). A signed-out request gets a
// 401, which stops EventSource retrying (issue 05, Decisions).
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  if (!(await currentMember(request.headers))) {
    return new Response('Sign in to see this room', { status: 401 })
  }
  const ip = clientIp(request.headers)
  return openRoomFeed({ slug, audience: 'dashboard', ip, signal: request.signal })
}
