import { NextRequest, NextResponse } from 'next/server'
import { and, eq } from 'drizzle-orm'
import { getDb } from '@/db'
import { parties, participants } from '@/db/schema'
import { getOrganizerDashboardData } from '@/lib/party-service'
import { normalizeOptionalText } from '@/lib/security'
import { updateParticipantSchema } from '@/lib/validation'

type RouteParams = { params: Promise<{ token: string; participantId: string }> }

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const { token, participantId } = await params
    const id = Number(participantId)
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: 'Invalid participant ID' }, { status: 400 })
    }

    const json = await request.json()
    const parsed = updateParticipantSchema.safeParse(json)
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid input' }, { status: 400 })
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

    const [existing] = await db
      .select()
      .from(participants)
      .where(and(eq(participants.id, id), eq(participants.partyId, party.id)))
      .limit(1)

    if (!existing) {
      return NextResponse.json({ error: 'Participant not found' }, { status: 404 })
    }

    await db
      .update(participants)
      .set({
        name: parsed.data.name ?? existing.name,
        email:
          parsed.data.email !== undefined
            ? normalizeOptionalText(parsed.data.email)
            : existing.email,
      })
      .where(eq(participants.id, existing.id))

    const updated = await getOrganizerDashboardData(token)
    return NextResponse.json(updated)
  } catch (err) {
    console.error('[PATCH participant] Error:', err)
    return NextResponse.json({ error: 'Failed to update participant' }, { status: 500 })
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const { token, participantId } = await params
    const id = Number(participantId)
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: 'Invalid participant ID' }, { status: 400 })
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
        { error: 'Cannot remove participants after names have been drawn.' },
        { status: 409 }
      )
    }

    const [existing] = await db
      .select()
      .from(participants)
      .where(and(eq(participants.id, id), eq(participants.partyId, party.id)))
      .limit(1)

    if (!existing) {
      return NextResponse.json({ error: 'Participant not found' }, { status: 404 })
    }

    if (existing.isOrganizer) {
      return NextResponse.json({ error: 'Cannot remove the organizer.' }, { status: 400 })
    }

    await db.delete(participants).where(eq(participants.id, existing.id))
    const updated = await getOrganizerDashboardData(token)
    return NextResponse.json(updated)
  } catch (err) {
    console.error('[DELETE participant] Error:', err)
    return NextResponse.json({ error: 'Failed to remove participant' }, { status: 500 })
  }
}
