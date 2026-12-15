import { currentMember } from '@/access/member'
import { clientIp } from '@/limits'
import { openRoomFeed, signedOutFeed } from '@/realtime/broadcast'

export const dynamic = 'force-dynamic'

// The members-only dashboard feed (0031, 0040). A signed-out request gets a
// `signed-out` event, so the page can ask to sign in (issue 08, Decisions).
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  if (!(await currentMember(request.headers))) return signedOutFeed()
  const ip = clientIp(request.headers)
  return openRoomFeed({ slug, audience: 'dashboard', ip, signal: request.signal })
}
