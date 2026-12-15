import { NextRequest, NextResponse } from 'next/server'
import { getParticipantPortalData } from '@/lib/party-service'

type RouteParams = { params: Promise<{ token: string }> }

export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const { token } = await params
    const data = await getParticipantPortalData(token)
    if (!data) {
      return NextResponse.json({ error: 'Participant link not found' }, { status: 404 })
    }
    return NextResponse.json(data)
  } catch (err) {
    console.error('[GET participant] Error:', err)
    return NextResponse.json({ error: 'Failed to load participant page' }, { status: 500 })
  }
}
