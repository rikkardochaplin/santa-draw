import { NextRequest, NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import { getDb } from '@/db'
import { parties, participants } from '@/db/schema'
import { getParticipantPortalData } from '@/lib/party-service'

type RouteParams = { params: Promise<{ token: string }> }

export async function POST(_request: NextRequest, { params }: RouteParams) {
  try {
    const { token } = await params
    const db = await getDb()

    const [me] = await db
      .select()
      .from(participants)
      .where(eq(participants.accessToken, token))
      .limit(1)

    if (!me) {
      return NextResponse.json({ error: 'Participant not found' }, { status: 404 })
    }

    const [party] = await db
      .select()
      .from(parties)
      .where(eq(parties.id, me.partyId))
      .limit(1)

    if (!party || party.status !== 'drawn') {
      return NextResponse.json(
        { error: 'Names have not been drawn yet by the organizer.' },
        { status: 409 }
      )
    }

    if (!me.revealedAt) {
      await db
        .update(participants)
        .set({ revealedAt: new Date() })
        .where(eq(participants.id, me.id))
    }

    const data = await getParticipantPortalData(token)
    return NextResponse.json(data)
  } catch (err) {
    console.error('[POST reveal] Error:', err)
    return NextResponse.json({ error: 'Failed to reveal match' }, { status: 500 })
  }
}
