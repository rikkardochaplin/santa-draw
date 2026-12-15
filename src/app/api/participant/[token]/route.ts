import { after, NextRequest, NextResponse } from 'next/server'
import { and, eq } from 'drizzle-orm'
import { getDb } from '@/db'
import { assignments, participants } from '@/db/schema'
import { notifySantaOfGifteeWishlist } from '@/lib/email'
import { getParticipantPortalData } from '@/lib/party-service'
import { normalizeOptionalText } from '@/lib/security'
import { updateSelfProfileSchema } from '@/lib/validation'

type RouteParams = { params: Promise<{ token: string }> }

export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const { token } = await params
    const data = await getParticipantPortalData(token)
    if (!data) {
      return NextResponse.json({ error: 'Participant link not found' }, { status: 404 })
    }
    return NextResponse.json(data)
  } catch (err) {
    console.error('[GET participant] Error:', err)
    return NextResponse.json({ error: 'Failed to load participant page' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const { token } = await params
    const json = await request.json()
    const parsed = updateSelfProfileSchema.safeParse(json)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Format email tidak valid / Invalid email format' },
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

    const hadEmailBefore = Boolean(me.email)
    const nextEmail = normalizeOptionalText(parsed.data.email)

    await db
      .update(participants)
      .set({ email: nextEmail })
      .where(eq(participants.id, me.id))

    // If participant just added their email for the first time and already has a giftee,
    // queue their giftee's existing wishlist email in the background so save stays instant!
    let emailQueued = false
    if (!hadEmailBefore && nextEmail) {
      const [asGiver] = await db
        .select()
        .from(assignments)
        .where(and(eq(assignments.partyId, me.partyId), eq(assignments.giverId, me.id)))
        .limit(1)

      if (asGiver) {
        const origin = request.nextUrl.origin
        emailQueued = true
        after(async () => {
          await notifySantaOfGifteeWishlist({
            partyId: me.partyId,
            gifteeParticipantId: asGiver.receiverId,
            reason: 'manual_linked',
            origin,
          })
        })
      }
    }

    const data = await getParticipantPortalData(token)
    const hasGifteeWishlist = Boolean(data?.giftee && data.giftee.wishlist.length > 0)
    return NextResponse.json({
      ...data,
      emailNotification: emailQueued && hasGifteeWishlist ? { sent: true, mode: 'queued' } : null,
    })
  } catch (err) {
    console.error('[PATCH participant] Error:', err)
    return NextResponse.json({ error: 'Failed to update email' }, { status: 500 })
  }
}
