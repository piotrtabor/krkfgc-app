import { openRoomFeed } from '@/realtime/broadcast'

export const dynamic = 'force-dynamic'

// The public overlay feed (0031, 0040). A one-line adapter.
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  return openRoomFeed({ slug, audience: 'overlay', signal: request.signal })
}
