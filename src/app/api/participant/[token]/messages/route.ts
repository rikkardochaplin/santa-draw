import { NextRequest, NextResponse } from 'next/server'
import { and, eq } from 'drizzle-orm'
import { getDb } from '@/db'
import { anonymousMessages, assignments, participants } from '@/db/schema'
import { sendMessageSchema } from '@/lib/validation'

type RouteParams = { params: Promise<{ token: string }> }

export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { token } = await params
    const json = await request.json()
    const parsed = sendMessageSchema.safeParse(json)

    if (!parsed.success) {
      return NextResponse.json({ error: 'Message cannot be empty' }, { status: 400 })
    }

    const db = await getDb()
    const [me] = await db
      .select({
        id: participants.id,
        partyId: participants.partyId,
        revealedAt: participants.revealedAt,
      })
      .from(participants)
      .where(eq(participants.accessToken, token))
      .limit(1)

    if (!me) {
      return NextResponse.json({ error: 'Participant not found' }, { status: 404 })
    }

    const { channel, body } = parsed.data

    if (channel === 'to_giftee') {
      if (!me.revealedAt) {
        return NextResponse.json({ error: 'Reveal your match before messaging them' }, { status: 403 })
      }
      const [asGiver] = await db
        .select({ id: assignments.id })
        .from(assignments)
        .where(and(eq(assignments.partyId, me.partyId), eq(assignments.giverId, me.id)))
        .limit(1)

      if (!asGiver) {
        return NextResponse.json({ error: 'No active draw assignment' }, { status: 409 })
      }

      const [inserted] = await db
        .insert(anonymousMessages)
        .values({
          partyId: me.partyId,
          assignmentId: asGiver.id,
          senderRole: 'santa',
          body,
        })
        .returning()

      return NextResponse.json(
        {
          channel,
          message: {
            id: inserted.id,
            senderRole: 'santa' as const,
            body: inserted.body,
            createdAt: inserted.createdAt.toISOString(),
          },
        },
        { status: 201 }
      )
    }

    const [asReceiver] = await db
      .select({ id: assignments.id })
      .from(assignments)
      .where(and(eq(assignments.partyId, me.partyId), eq(assignments.receiverId, me.id)))
      .limit(1)

    if (!asReceiver) {
      return NextResponse.json({ error: 'No active draw assignment' }, { status: 409 })
    }

    const [inserted] = await db
      .insert(anonymousMessages)
      .values({
        partyId: me.partyId,
        assignmentId: asReceiver.id,
        senderRole: 'giftee',
        body,
      })
      .returning()

    return NextResponse.json(
      {
        channel,
        message: {
          id: inserted.id,
          senderRole: 'giftee' as const,
          body: inserted.body,
          createdAt: inserted.createdAt.toISOString(),
        },
      },
      { status: 201 }
    )
  } catch (err) {
    console.error('[POST anonymous message] Error:', err)
    return NextResponse.json({ error: 'Failed to send message' }, { status: 500 })
  }
}
