import { NextRequest, NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import { getDb } from '@/db'
import { parties } from '@/db/schema'
import { getOrganizerDashboardData } from '@/lib/party-service'
import { normalizeOptionalText } from '@/lib/security'
import { parseBudgetAmount, updatePartySchema } from '@/lib/validation'

type RouteParams = { params: Promise<{ token: string }> }

export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const { token } = await params
    const data = await getOrganizerDashboardData(token)
    if (!data) {
      return NextResponse.json({ error: 'Party not found' }, { status: 404 })
    }
    return NextResponse.json(data)
  } catch (err) {
    console.error('[GET /api/parties/[token]] Error:', err)
    return NextResponse.json({ error: 'Failed to load party' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const { token } = await params
    const json = await request.json()
    const parsed = updatePartySchema.safeParse(json)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    const db = await getDb()
    const [existing] = await db
      .select()
      .from(parties)
      .where(eq(parties.organizerToken, token))
      .limit(1)

    if (!existing) {
      return NextResponse.json({ error: 'Party not found' }, { status: 404 })
    }

    const d = parsed.data
    await db
      .update(parties)
      .set({
        name: d.name ?? existing.name,
        eventDate: d.eventDate !== undefined ? normalizeOptionalText(d.eventDate) : existing.eventDate,
        budgetAmount:
          d.budgetAmount !== undefined ? parseBudgetAmount(d.budgetAmount) : existing.budgetAmount,
        budgetCurrency: d.budgetCurrency ?? existing.budgetCurrency,
        location: d.location !== undefined ? normalizeOptionalText(d.location) : existing.location,
        notes: d.notes !== undefined ? normalizeOptionalText(d.notes) : existing.notes,
        updatedAt: new Date(),
      })
      .where(eq(parties.id, existing.id))

    const updated = await getOrganizerDashboardData(token)
    return NextResponse.json(updated)
  } catch (err) {
    console.error('[PATCH /api/parties/[token]] Error:', err)
    return NextResponse.json({ error: 'Failed to update party' }, { status: 500 })
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const { token } = await params
    const db = await getDb()
    const deleted = await db
      .delete(parties)
      .where(eq(parties.organizerToken, token))
      .returning({ id: parties.id })

    if (deleted.length === 0) {
      return NextResponse.json({ error: 'Party not found' }, { status: 404 })
    }
    return NextResponse.json({ deleted: true })
  } catch (err) {
    console.error('[DELETE /api/parties/[token]] Error:', err)
    return NextResponse.json({ error: 'Failed to delete party' }, { status: 500 })
  }
}
