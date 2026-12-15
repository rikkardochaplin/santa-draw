import { NextRequest, NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import { getDb } from '@/db'
import { parties, participants } from '@/db/schema'
import { getOrganizerDashboardData } from '@/lib/party-service'
import { generateSecretToken, normalizeOptionalText } from '@/lib/security'
import { addParticipantSchema } from '@/lib/validation'

type RouteParams = { params: Promise<{ token: string }> }

export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { token } = await params
    const json = await request.json()
    const parsed = addParticipantSchema.safeParse(json)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    const db = await getDb()
    const [party] = await db
      .select()
      .from(parties)
      .where(eq(parties.organizerToken, token))
      .limit(1)

    if (!party) {
      return NextResponse.json({ error: 'Party not found' }, { status: 404 })
    }

    if (party.status === 'drawn' && party.drawMode !== 'manual') {
      return NextResponse.json(
        { error: 'Cannot add participants after names have been drawn. Reset/redraw to change the list.' },
        { status: 409 }
      )
    }

    await db.insert(participants).values({
      partyId: party.id,
      accessToken: generateSecretToken(20),
      name: parsed.data.name,
      email: normalizeOptionalText(parsed.data.email),
      isOrganizer: false,
    })

    const updated = await getOrganizerDashboardData(token)
    return NextResponse.json(updated, { status: 201 })
  } catch (err) {
    console.error('[POST /api/parties/[token]/participants] Error:', err)
    return NextResponse.json({ error: 'Failed to add participant' }, { status: 500 })
  }
}
