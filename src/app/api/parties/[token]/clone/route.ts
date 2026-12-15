import { NextRequest, NextResponse } from 'next/server'
import { asc, eq } from 'drizzle-orm'
import { getDb } from '@/db'
import { exclusions, parties, participants } from '@/db/schema'
import { generatePartyCode, generateSecretToken } from '@/lib/security'

type RouteParams = { params: Promise<{ token: string }> }

export async function POST(_request: NextRequest, { params }: RouteParams) {
  try {
    const { token } = await params
    const db = await getDb()

    const [source] = await db
      .select()
      .from(parties)
      .where(eq(parties.organizerToken, token))
      .limit(1)

    if (!source) {
      return NextResponse.json({ error: 'Party not found' }, { status: 404 })
    }

    const sourceParticipants = await db
      .select()
      .from(participants)
      .where(eq(participants.partyId, source.id))
      .orderBy(asc(participants.id))

    const sourceExclusions = await db
      .select()
      .from(exclusions)
      .where(eq(exclusions.partyId, source.id))

    const nextYear = new Date().getFullYear() + 1
    const clonedName = /\b20\d{2}\b/.test(source.name)
      ? source.name.replace(/\b20\d{2}\b/, String(nextYear))
      : `${source.name} (${nextYear})`

    const newOrganizerToken = generateSecretToken(24)
    const [clonedParty] = await db
      .insert(parties)
      .values({
        code: generatePartyCode(),
        organizerToken: newOrganizerToken,
        name: clonedName,
        organizerName: source.organizerName,
        organizerEmail: source.organizerEmail,
        eventDate: null,
        budgetAmount: source.budgetAmount,
        budgetCurrency: source.budgetCurrency,
        location: source.location,
        notes: source.notes,
        drawMode: source.drawMode,
        status: source.drawMode === 'manual' ? 'drawn' : 'draft',
        drawnAt: source.drawMode === 'manual' ? new Date() : null,
      })
      .returning()

    const insertedParticipants = await db
      .insert(participants)
      .values(
        sourceParticipants.map((p) => ({
          partyId: clonedParty.id,
          accessToken: generateSecretToken(20),
          name: p.name,
          email: p.email,
          isOrganizer: p.isOrganizer,
        }))
      )
      .returning()

    const oldToNewId = new Map<number, number>()
    sourceParticipants.forEach((oldP, idx) => {
      oldToNewId.set(oldP.id, insertedParticipants[idx].id)
    })

    const mappedExclusions = sourceExclusions
      .map((ex) => {
        const giverId = oldToNewId.get(ex.giverId)
        const excludedReceiverId = oldToNewId.get(ex.excludedReceiverId)
        if (!giverId || !excludedReceiverId) return null
        return {
          partyId: clonedParty.id,
          giverId,
          excludedReceiverId,
        }
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)

    if (mappedExclusions.length > 0) {
      await db.insert(exclusions).values(mappedExclusions).onConflictDoNothing()
    }

    return NextResponse.json(
      {
        organizerToken: clonedParty.organizerToken,
        code: clonedParty.code,
        name: clonedParty.name,
        participantCount: insertedParticipants.length,
      },
      { status: 201 }
    )
  } catch (err) {
    console.error('[POST clone] Error:', err)
    return NextResponse.json({ error: 'Failed to reuse group' }, { status: 500 })
  }
}
