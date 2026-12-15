import { NextRequest, NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import { getDb } from '@/db'
import { parties } from '@/db/schema'
import { getAdminSession } from '@/lib/admin-auth'
import { getAdminOverviewData } from '@/lib/admin-service'

type RouteParams = { params: Promise<{ id: string }> }

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const session = await getAdminSession()
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params
    const partyId = Number(id)
    if (!Number.isInteger(partyId) || partyId <= 0) {
      return NextResponse.json({ error: 'Invalid party ID' }, { status: 400 })
    }

    const db = await getDb()
    const [existing] = await db
      .select({ id: parties.id })
      .from(parties)
      .where(eq(parties.id, partyId))
      .limit(1)

    if (!existing) {
      return NextResponse.json({ error: 'Party not found' }, { status: 404 })
    }

    await db.delete(parties).where(eq(parties.id, partyId))

    const overview = await getAdminOverviewData()
    return NextResponse.json({
      admin: { email: session.email, role: session.role },
      ...overview,
    })
  } catch (err) {
    console.error('[DELETE /api/admin/parties/[id]] Error:', err)
    return NextResponse.json({ error: 'Failed to delete party' }, { status: 500 })
  }
}
