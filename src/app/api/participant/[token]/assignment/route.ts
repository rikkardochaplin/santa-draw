import { after, NextRequest, NextResponse } from 'next/server'
import { and, eq, ne } from 'drizzle-orm'
import { getDb } from '@/db'
import { assignments, parties, participants, wishlistItems } from '@/db/schema'
import { notifySantaOfGifteeWishlist } from '@/lib/email'
import { getParticipantPortalData } from '@/lib/party-service'
import { normalizeOptionalText } from '@/lib/security'
import { setManualAssignmentSchema } from '@/lib/validation'

type RouteParams = { params: Promise<{ token: string }> }

export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { token } = await params
    const json = await request.json()
    const parsed = setManualAssignmentSchema.safeParse(json)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Pilih nama yang valid / Invalid selection', details: parsed.error.flatten().fieldErrors },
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

    const [party] = await db
      .select()
      .from(parties)
      .where(eq(parties.id, me.partyId))
      .limit(1)

    if (!party) {
      return NextResponse.json({ error: 'Party not found' }, { status: 404 })
    }

    if (party.drawMode !== 'manual') {
      return NextResponse.json(
        { error: 'Manual pairing is only enabled for parties created in manual mode.' },
        { status: 403 }
      )
    }

    const { receiverId } = parsed.data
    if (receiverId === me.id) {
      return NextResponse.json(
        { error: 'Kamu tidak bisa memilih namamu sendiri / You cannot select yourself.' },
        { status: 400 }
      )
    }

    const [receiver] = await db
      .select()
      .from(participants)
      .where(and(eq(participants.id, receiverId), eq(participants.partyId, party.id)))
      .limit(1)

    if (!receiver) {
      return NextResponse.json({ error: 'Selected participant not found in this party' }, { status: 404 })
    }

    // Check if another participant already claimed this receiver
    const [existingClaimByOther] = await db
      .select({ id: assignments.id })
      .from(assignments)
      .where(
        and(
          eq(assignments.partyId, party.id),
          eq(assignments.receiverId, receiver.id),
          ne(assignments.giverId, me.id)
        )
      )
      .limit(1)

    if (existingClaimByOther) {
      return NextResponse.json(
        {
          error:
            'Nama ini sudah dipilih oleh peserta lain. Coba cek lagi hasil undian kemarin ya! / This person was already claimed by another participant.',
        },
        { status: 409 }
      )
    }

    // Check if I already had a previous assignment
    const [myExisting] = await db
      .select()
      .from(assignments)
      .where(and(eq(assignments.partyId, party.id), eq(assignments.giverId, me.id)))
      .limit(1)

    if (myExisting && myExisting.receiverId !== receiver.id) {
      // Reset santa claim checkboxes on old receiver's wishlist before switching
      await db
        .update(wishlistItems)
        .set({ isClaimedBySanta: false })
        .where(eq(wishlistItems.participantId, myExisting.receiverId))

      await db.delete(assignments).where(eq(assignments.id, myExisting.id))
      await db.insert(assignments).values({
        partyId: party.id,
        giverId: me.id,
        receiverId: receiver.id,
      })
    } else if (!myExisting) {
      await db.insert(assignments).values({
        partyId: party.id,
        giverId: me.id,
        receiverId: receiver.id,
      })
    }

    // Update revealedAt (so giftee workspace is unlocked) and email if supplied
    const nextEmail =
      parsed.data.email !== undefined ? normalizeOptionalText(parsed.data.email) : me.email

    await db
      .update(participants)
      .set({
        revealedAt: me.revealedAt ?? new Date(),
        email: nextEmail,
      })
      .where(eq(participants.id, me.id))

    // Smart trigger: send existing wishlist email in the background so saving is instant!
    const origin = request.nextUrl.origin
    after(async () => {
      await notifySantaOfGifteeWishlist({
        partyId: party.id,
        gifteeParticipantId: receiver.id,
        reason: 'manual_linked',
        origin,
      })
    })

    const data = await getParticipantPortalData(token)
    return NextResponse.json({
      ...data,
      emailNotification: {
        sent: Boolean(nextEmail && data?.giftee && data.giftee.wishlist.length > 0),
        mode: 'queued',
      },
    })
  } catch (err) {
    console.error('[POST manual assignment] Error:', err)
    return NextResponse.json({ error: 'Failed to save your Secret Santa match' }, { status: 500 })
  }
}
