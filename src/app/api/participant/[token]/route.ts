import { NextRequest, NextResponse } from 'next/server'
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
    // send them their giftee's existing wishlist right away!
    let emailNotification: { sent: boolean; mode: string } | null = null
    if (!hadEmailBefore && nextEmail) {
      const [asGiver] = await db
        .select()
        .from(assignments)
        .where(and(eq(assignments.partyId, me.partyId), eq(assignments.giverId, me.id)))
        .limit(1)

      if (asGiver) {
        const res = await notifySantaOfGifteeWishlist({
          partyId: me.partyId,
          gifteeParticipantId: asGiver.receiverId,
          reason: 'manual_linked',
          origin: request.nextUrl.origin,
        })
        emailNotification = { sent: res.sent, mode: res.mode }
      }
    }

    const data = await getParticipantPortalData(token)
    return NextResponse.json({ ...data, emailNotification })
  } catch (err) {
    console.error('[PATCH participant] Error:', err)
    return NextResponse.json({ error: 'Failed to update email' }, { status: 500 })
  }
}
