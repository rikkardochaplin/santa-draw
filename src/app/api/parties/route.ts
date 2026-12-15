import { NextRequest, NextResponse } from 'next/server'
import { getDb } from '@/db'
import { exclusions, parties, participants } from '@/db/schema'
import { checkSolvability } from '@/lib/draw-engine'
import { generatePartyCode, generateSecretToken, normalizeOptionalText } from '@/lib/security'
import { createPartySchema, parseBudgetAmount } from '@/lib/validation'

export async function POST(request: NextRequest) {
  try {
    const json = await request.json()
    const parsed = createPartySchema.safeParse(json)

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: 'Validation failed',
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      )
    }

    const data = parsed.data
    const allPeople = [
      {
        name: data.organizerName,
        email: normalizeOptionalText(data.organizerEmail),
        isOrganizer: true,
      },
      ...data.participants.map((p) => ({
        name: p.name,
        email: normalizeOptionalText(p.email),
        isOrganizer: false,
      })),
    ]

    // Expand initial exclusions using 0-based index (0 = organizer, 1..n = other participants)
    const normalizedExclusions: Array<{ giverIdx: number; receiverIdx: number }> = []
    const seenPairs = new Set<string>()

    for (const ex of data.exclusions) {
      if (
        ex.giverIndex < 0 ||
        ex.giverIndex >= allPeople.length ||
        ex.excludedReceiverIndex < 0 ||
        ex.excludedReceiverIndex >= allPeople.length ||
        ex.giverIndex === ex.excludedReceiverIndex
      ) {
        continue
      }
      const key1 = `${ex.giverIndex}:${ex.excludedReceiverIndex}`
      if (!seenPairs.has(key1)) {
        seenPairs.add(key1)
        normalizedExclusions.push({
          giverIdx: ex.giverIndex,
          receiverIdx: ex.excludedReceiverIndex,
        })
      }
      if (ex.mutual) {
        const key2 = `${ex.excludedReceiverIndex}:${ex.giverIndex}`
        if (!seenPairs.has(key2)) {
          seenPairs.add(key2)
          normalizedExclusions.push({
            giverIdx: ex.excludedReceiverIndex,
            receiverIdx: ex.giverIndex,
          })
        }
      }
    }

    const drawMode = data.drawMode ?? 'auto'
    const isManualMode = drawMode === 'manual'

    if (!isManualMode) {
      const solvability = checkSolvability(
        allPeople.map((_, idx) => idx),
        normalizedExclusions.map((e) => ({
          giverId: e.giverIdx,
          excludedReceiverId: e.receiverIdx,
        }))
      )

      if (!solvability.solvable) {
        return NextResponse.json(
          {
            error:
              solvability.reason === 'min_participants'
                ? 'At least 3 participants are required.'
                : 'The chosen exclusion rules make a valid draw impossible. Please remove one or more exclusions.',
          },
          { status: 422 }
        )
      }
    }

    const db = await getDb()
    const organizerToken = generateSecretToken(24)
    const code = generatePartyCode()

    const [createdParty] = await db
      .insert(parties)
      .values({
        code,
        organizerToken,
        name: data.name,
        organizerName: data.organizerName,
        organizerEmail: normalizeOptionalText(data.organizerEmail),
        eventDate: normalizeOptionalText(data.eventDate),
        budgetAmount: parseBudgetAmount(data.budgetAmount),
        budgetCurrency: data.budgetCurrency,
        location: normalizeOptionalText(data.location),
        notes: normalizeOptionalText(data.notes),
        drawMode,
        status: isManualMode ? 'drawn' : 'draft',
        drawnAt: isManualMode ? new Date() : null,
      })
      .returning()

    const createdParticipants = await db
      .insert(participants)
      .values(
        allPeople.map((person) => ({
          partyId: createdParty.id,
          accessToken: generateSecretToken(20),
          name: person.name,
          email: person.email,
          isOrganizer: person.isOrganizer,
        }))
      )
      .returning()

    if (!isManualMode && normalizedExclusions.length > 0) {
      await db.insert(exclusions).values(
        normalizedExclusions.map((ex) => ({
          partyId: createdParty.id,
          giverId: createdParticipants[ex.giverIdx].id,
          excludedReceiverId: createdParticipants[ex.receiverIdx].id,
        }))
      )
    }

    const organizerParticipant = createdParticipants.find((p) => p.isOrganizer)

    return NextResponse.json(
      {
        organizerToken: createdParty.organizerToken,
        code: createdParty.code,
        name: createdParty.name,
        drawMode: createdParty.drawMode,
        status: createdParty.status,
        organizerParticipantToken: organizerParticipant?.accessToken ?? null,
        participantCount: createdParticipants.length,
      },
      { status: 201 }
    )
  } catch (err) {
    console.error('[POST /api/parties] Error:', err)
    return NextResponse.json({ error: 'Failed to create Secret Santa party' }, { status: 500 })
  }
}
