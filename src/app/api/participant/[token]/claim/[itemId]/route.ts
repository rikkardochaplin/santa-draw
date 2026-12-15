import { NextRequest, NextResponse } from 'next/server'
import { and, eq } from 'drizzle-orm'
import { getDb } from '@/db'
import { assignments, participants, wishlistItems } from '@/db/schema'
import { getParticipantPortalData } from '@/lib/party-service'

type RouteParams = { params: Promise<{ token: string; itemId: string }> }

// Allows a Secret Santa to privately check off an item on their assigned giftee's wishlist
export async function POST(_request: NextRequest, { params }: RouteParams) {
  try {
    const { token, itemId } = await params
    const id = Number(itemId)
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: 'Invalid item ID' }, { status: 400 })
    }

    const db = await getDb()
    const [me] = await db
      .select()
      .from(participants)
      .where(eq(participants.accessToken, token))
      .limit(1)

    if (!me || !me.revealedAt) {
      return NextResponse.json({ error: 'Reveal your match first' }, { status: 403 })
    }

    const [myAssignment] = await db
      .select()
      .from(assignments)
      .where(and(eq(assignments.partyId, me.partyId), eq(assignments.giverId, me.id)))
      .limit(1)

    if (!myAssignment) {
      return NextResponse.json({ error: 'No active assignment found' }, { status: 404 })
    }

    const [item] = await db
      .select()
      .from(wishlistItems)
      .where(and(eq(wishlistItems.id, id), eq(wishlistItems.participantId, myAssignment.receiverId)))
      .limit(1)

    if (!item) {
      return NextResponse.json({ error: 'Wishlist item not found for your giftee' }, { status: 404 })
    }

    await db
      .update(wishlistItems)
      .set({
        isClaimedBySanta: !item.isClaimedBySanta,
        updatedAt: new Date(),
      })
      .where(eq(wishlistItems.id, item.id))

    const data = await getParticipantPortalData(token)
    return NextResponse.json(data)
  } catch (err) {
    console.error('[POST claim wishlist] Error:', err)
    return NextResponse.json({ error: 'Failed to update item status' }, { status: 500 })
  }
}
