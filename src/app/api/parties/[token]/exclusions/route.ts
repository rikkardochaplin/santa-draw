import { NextRequest, NextResponse } from 'next/server'
import { and, eq } from 'drizzle-orm'
import { getDb } from '@/db'
import { exclusions, parties, participants } from '@/db/schema'
import { getOrganizerDashboardData } from '@/lib/party-service'
import { addExclusionSchema } from '@/lib/validation'

type RouteParams = { params: Promise<{ token: string }> }

export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { token } = await params
    const json = await request.json()
    const parsed = addExclusionSchema.safeParse(json)

    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid exclusion rule' }, { status: 400 })
    }

    const { giverId, excludedReceiverId, mutual } = parsed.data
    if (giverId === excludedReceiverId) {
      return NextResponse.json({ error: 'Cannot exclude a participant from themselves' }, { status: 400 })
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

    if (party.status === 'drawn') {
      return NextResponse.json(
        { error: 'Exclusions cannot be edited after drawing names.' },
        { status: 409 }
      )
    }

    const partyMembers = await db
      .select({ id: participants.id })
      .from(participants)
      .where(eq(participants.partyId, party.id))

    const memberIds = new Set(partyMembers.map((m) => m.id))
    if (!memberIds.has(giverId) || !memberIds.has(excludedReceiverId)) {
      return NextResponse.json({ error: 'Participants do not belong to this party' }, { status: 400 })
    }

    const pairsToInsert = [{ partyId: party.id, giverId, excludedReceiverId }]
    if (mutual) {
      pairsToInsert.push({
        partyId: party.id,
        giverId: excludedReceiverId,
        excludedReceiverId: giverId,
      })
    }

    await db.insert(exclusions).values(pairsToInsert).onConflictDoNothing()

    const updated = await getOrganizerDashboardData(token)
    return NextResponse.json(updated, { status: 201 })
  } catch (err) {
    console.error('[POST exclusions] Error:', err)
    return NextResponse.json({ error: 'Failed to add exclusion' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { token } = await params
    const exclusionIdParam = request.nextUrl.searchParams.get('id')
    const exclusionId = Number(exclusionIdParam)
    if (!Number.isInteger(exclusionId) || exclusionId <= 0) {
      return NextResponse.json({ error: 'Invalid exclusion ID' }, { status: 400 })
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

    if (party.status === 'drawn') {
      return NextResponse.json(
        { error: 'Exclusions cannot be edited after drawing names.' },
        { status: 409 }
      )
    }

    await db
      .delete(exclusions)
      .where(and(eq(exclusions.id, exclusionId), eq(exclusions.partyId, party.id)))

    const updated = await getOrganizerDashboardData(token)
    return NextResponse.json(updated)
  } catch (err) {
    console.error('[DELETE exclusions] Error:', err)
    return NextResponse.json({ error: 'Failed to remove exclusion' }, { status: 500 })
  }
}
