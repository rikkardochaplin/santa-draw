import { NextRequest, NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import { getDb } from '@/db'
import { assignments, exclusions, parties, participants, wishlistItems } from '@/db/schema'
import { generateSecretSantaDraw } from '@/lib/draw-engine'
import { getOrganizerDashboardData } from '@/lib/party-service'

type RouteParams = { params: Promise<{ token: string }> }

export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { token } = await params
    const body = await request.json().catch(() => ({}))
    const action: 'draw' | 'reset' = body?.action === 'reset' ? 'reset' : 'draw'
    const redraw = Boolean(body?.redraw)

    const db = await getDb()
    const [party] = await db
      .select()
      .from(parties)
      .where(eq(parties.organizerToken, token))
      .limit(1)

    if (!party) {
      return NextResponse.json({ error: 'Party not found' }, { status: 404 })
    }

    if (party.drawMode === 'manual') {
      return NextResponse.json(
        { error: 'This party is in manual pairing mode — participants enter who they drew themselves.' },
        { status: 409 }
      )
    }

    const partyParticipants = await db
      .select()
      .from(participants)
      .where(eq(participants.partyId, party.id))

    if (action === 'reset') {
      await db.delete(assignments).where(eq(assignments.partyId, party.id))
      await db
        .update(participants)
        .set({ revealedAt: null })
        .where(eq(participants.partyId, party.id))

      for (const p of partyParticipants) {
        await db
          .update(wishlistItems)
          .set({ isClaimedBySanta: false })
          .where(eq(wishlistItems.participantId, p.id))
      }

      await db
        .update(parties)
        .set({ status: 'draft', drawnAt: null, updatedAt: new Date() })
        .where(eq(parties.id, party.id))

      const updated = await getOrganizerDashboardData(token)
      return NextResponse.json(updated)
    }

    if (party.status === 'drawn' && !redraw) {
      return NextResponse.json(
        { error: 'Names have already been drawn. Pass redraw: true to draw again.' },
        { status: 409 }
      )
    }

    if (partyParticipants.length < 3) {
      return NextResponse.json(
        { error: 'At least 3 participants are required to draw names.' },
        { status: 422 }
      )
    }

    const partyExclusions = await db
      .select()
      .from(exclusions)
      .where(eq(exclusions.partyId, party.id))

    const drawnPairs = generateSecretSantaDraw(
      partyParticipants.map((p) => p.id),
      partyExclusions.map((e) => ({
        giverId: e.giverId,
        excludedReceiverId: e.excludedReceiverId,
      }))
    )

    if (!drawnPairs) {
      return NextResponse.json(
        {
          error:
            'No valid Secret Santa pairing exists with the current exclusions. Remove one or more exclusion rules and try again.',
        },
        { status: 422 }
      )
    }

    // Clear previous draw if redrawing
    await db.delete(assignments).where(eq(assignments.partyId, party.id))
    await db
      .update(participants)
      .set({ revealedAt: null })
      .where(eq(participants.partyId, party.id))

    for (const p of partyParticipants) {
      await db
        .update(wishlistItems)
        .set({ isClaimedBySanta: false })
        .where(eq(wishlistItems.participantId, p.id))
    }

    await db.insert(assignments).values(
      drawnPairs.map((pair) => ({
        partyId: party.id,
        giverId: pair.giverId,
        receiverId: pair.receiverId,
      }))
    )

    await db
      .update(parties)
      .set({
        status: 'drawn',
        drawnAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(parties.id, party.id))

    const updated = await getOrganizerDashboardData(token)
    return NextResponse.json(updated)
  } catch (err) {
    console.error('[POST draw] Error:', err)
    return NextResponse.json({ error: 'Failed to draw names' }, { status: 500 })
  }
}
