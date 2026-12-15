import { after, NextRequest, NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import { getDb } from '@/db'
import { participants, wishlistItems } from '@/db/schema'
import { notifySantaOfGifteeWishlist } from '@/lib/email'
import { getParticipantPortalData } from '@/lib/party-service'
import { normalizeOptionalText, sanitizeOptionalUrl } from '@/lib/security'
import { createWishlistItemSchema } from '@/lib/validation'

type RouteParams = { params: Promise<{ token: string }> }

export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { token } = await params
    const json = await request.json()
    const parsed = createWishlistItemSchema.safeParse(json)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid wishlist item', details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      )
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

    const newItem = {
      title: parsed.data.title,
      url: sanitizeOptionalUrl(parsed.data.url),
      priceHint: normalizeOptionalText(parsed.data.priceHint),
      notes: normalizeOptionalText(parsed.data.notes),
    }

    await db.insert(wishlistItems).values({
      participantId: me.id,
      ...newItem,
    })

    // Send wishlist notification email in background after response so UI stays instant!
    const origin = request.nextUrl.origin
    after(async () => {
      await notifySantaOfGifteeWishlist({
        partyId: me.partyId,
        gifteeParticipantId: me.id,
        reason: 'item_added',
        highlightItem: newItem,
        origin,
      })
    })

    const data = await getParticipantPortalData(token)
    return NextResponse.json(data, { status: 201 })
  } catch (err) {
    console.error('[POST wishlist] Error:', err)
    return NextResponse.json({ error: 'Failed to add wishlist item' }, { status: 500 })
  }
}
