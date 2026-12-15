import { after, NextRequest, NextResponse } from 'next/server'
import { and, eq } from 'drizzle-orm'
import { getDb } from '@/db'
import { participants, wishlistItems } from '@/db/schema'
import { notifySantaOfGifteeWishlist } from '@/lib/email'
import { getParticipantPortalData } from '@/lib/party-service'
import { normalizeOptionalText, sanitizeOptionalUrl } from '@/lib/security'
import { updateWishlistItemSchema } from '@/lib/validation'

type RouteParams = { params: Promise<{ token: string; itemId: string }> }

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const { token, itemId } = await params
    const id = Number(itemId)
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: 'Invalid item ID' }, { status: 400 })
    }

    const json = await request.json()
    const parsed = updateWishlistItemSchema.safeParse(json)
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid wishlist update' }, { status: 400 })
    }

    const db = await getDb()
    const [me] = await db
      .select()
      .from(participants)
      .where(eq(participants.accessToken, token))
      .limit(1)

    if (!me) {
      return NextResponse.json({ error: 'Participant not found' }, { status: 404 })
    }

    const [existing] = await db
      .select()
      .from(wishlistItems)
      .where(and(eq(wishlistItems.id, id), eq(wishlistItems.participantId, me.id)))
      .limit(1)

    if (!existing) {
      return NextResponse.json({ error: 'Wishlist item not found' }, { status: 404 })
    }

    const updatedFields = {
      title: parsed.data.title ?? existing.title,
      url: parsed.data.url !== undefined ? sanitizeOptionalUrl(parsed.data.url) : existing.url,
      priceHint:
        parsed.data.priceHint !== undefined
          ? normalizeOptionalText(parsed.data.priceHint)
          : existing.priceHint,
      notes:
        parsed.data.notes !== undefined
          ? normalizeOptionalText(parsed.data.notes)
          : existing.notes,
    }

    await db
      .update(wishlistItems)
      .set({
        ...updatedFields,
        updatedAt: new Date(),
      })
      .where(eq(wishlistItems.id, existing.id))

    const origin = request.nextUrl.origin
    after(async () => {
      await notifySantaOfGifteeWishlist({
        partyId: me.partyId,
        gifteeParticipantId: me.id,
        reason: 'item_updated',
        highlightItem: updatedFields,
        origin,
      })
    })

    const data = await getParticipantPortalData(token)
    return NextResponse.json(data)
  } catch (err) {
    console.error('[PATCH wishlist item] Error:', err)
    return NextResponse.json({ error: 'Failed to update wishlist item' }, { status: 500 })
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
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

    if (!me) {
      return NextResponse.json({ error: 'Participant not found' }, { status: 404 })
    }

    await db
      .delete(wishlistItems)
      .where(and(eq(wishlistItems.id, id), eq(wishlistItems.participantId, me.id)))

    const data = await getParticipantPortalData(token)
    return NextResponse.json(data)
  } catch (err) {
    console.error('[DELETE wishlist item] Error:', err)
    return NextResponse.json({ error: 'Failed to delete wishlist item' }, { status: 500 })
  }
}
