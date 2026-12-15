import { asc, eq, and } from 'drizzle-orm'
import { getDb, getDbMode } from '@/db'
import {
  anonymousMessages,
  assignments,
  exclusions,
  parties,
  participants,
  wishlistItems,
} from '@/db/schema'
import { checkSolvability } from '@/lib/draw-engine'
import { isEmailConfigured } from '@/lib/email'

export interface OrganizerDashboardPayload {
  dbMode: 'neon' | 'pglite'
  emailConfigured: boolean
  party: {
    id: number
    code: string
    organizerToken: string
    name: string
    organizerName: string
    organizerEmail: string | null
    eventDate: string | null
    budgetAmount: string | null
    budgetCurrency: string
    location: string | null
    notes: string | null
    drawMode: 'auto' | 'manual'
    status: 'draft' | 'drawn'
    drawnAt: string | null
    createdAt: string
  }
  participants: Array<{
    id: number
    name: string
    email: string | null
    isOrganizer: boolean
    accessToken: string
    hasRevealed: boolean
    hasAssignedMatch: boolean
    revealedAt: string | null
    wishlistCount: number
  }>
  exclusions: Array<{
    id: number
    giverId: number
    excludedReceiverId: number
  }>
  solvability: {
    solvable: boolean
    reason?: 'min_participants' | 'impossible_exclusions'
  }
}

export async function getOrganizerDashboardData(
  organizerToken: string
): Promise<OrganizerDashboardPayload | null> {
  const db = await getDb()
  const [party] = await db
    .select()
    .from(parties)
    .where(eq(parties.organizerToken, organizerToken))
    .limit(1)

  if (!party) return null

  const partyParticipants = await db
    .select()
    .from(participants)
    .where(eq(participants.partyId, party.id))
    .orderBy(asc(participants.id))

  const partyExclusions = await db
    .select()
    .from(exclusions)
    .where(eq(exclusions.partyId, party.id))
    .orderBy(asc(exclusions.id))

  // Count wishlist items per participant
  const allWishlists = await db
    .select({
      participantId: wishlistItems.participantId,
    })
    .from(wishlistItems)
    .innerJoin(participants, eq(wishlistItems.participantId, participants.id))
    .where(eq(participants.partyId, party.id))

  const wishlistCounts = new Map<number, number>()
  for (const row of allWishlists) {
    wishlistCounts.set(row.participantId, (wishlistCounts.get(row.participantId) ?? 0) + 1)
  }

  // Track which participants have recorded their assignment (without ever exposing receiverId!)
  const giverRows = await db
    .select({ giverId: assignments.giverId })
    .from(assignments)
    .where(eq(assignments.partyId, party.id))

  const assignedGiverIds = new Set<number>(giverRows.map((r) => r.giverId))

  const solvability = checkSolvability(
    partyParticipants.map((p) => p.id),
    partyExclusions.map((e) => ({
      giverId: e.giverId,
      excludedReceiverId: e.excludedReceiverId,
    }))
  )

  return {
    dbMode: getDbMode(),
    emailConfigured: isEmailConfigured(),
    party: {
      id: party.id,
      code: party.code,
      organizerToken: party.organizerToken,
      name: party.name,
      organizerName: party.organizerName,
      organizerEmail: party.organizerEmail,
      eventDate: party.eventDate,
      budgetAmount: party.budgetAmount,
      budgetCurrency: party.budgetCurrency,
      location: party.location,
      notes: party.notes,
      drawMode: (party.drawMode === 'manual' ? 'manual' : 'auto') as 'auto' | 'manual',
      status: party.status as 'draft' | 'drawn',
      drawnAt: party.drawnAt ? party.drawnAt.toISOString() : null,
      createdAt: party.createdAt.toISOString(),
    },
    participants: partyParticipants.map((p) => ({
      id: p.id,
      name: p.name,
      email: p.email,
      isOrganizer: p.isOrganizer,
      accessToken: p.accessToken,
      hasRevealed: p.revealedAt !== null,
      hasAssignedMatch: assignedGiverIds.has(p.id),
      revealedAt: p.revealedAt ? p.revealedAt.toISOString() : null,
      wishlistCount: wishlistCounts.get(p.id) ?? 0,
    })),
    exclusions: partyExclusions.map((e) => ({
      id: e.id,
      giverId: e.giverId,
      excludedReceiverId: e.excludedReceiverId,
    })),
    solvability,
  }
}

export interface ParticipantPortalPayload {
  party: {
    code: string
    name: string
    organizerName: string
    eventDate: string | null
    budgetAmount: string | null
    budgetCurrency: string
    location: string | null
    notes: string | null
    drawMode: 'auto' | 'manual'
    status: 'draft' | 'drawn'
    drawnAt: string | null
  }
  me: {
    id: number
    name: string
    email: string | null
    isOrganizer: boolean
    revealedAt: string | null
    accessToken: string
  }
  roster: Array<{
    id: number
    name: string
    isOrganizer: boolean
  }>
  myWishlist: Array<{
    id: number
    title: string
    url: string | null
    priceHint: string | null
    notes: string | null
    createdAt: string
  }>
  giftee: {
    id: number
    name: string
    wishlist: Array<{
      id: number
      title: string
      url: string | null
      priceHint: string | null
      notes: string | null
      isClaimedBySanta: boolean
    }>
    messages: Array<{
      id: number
      senderRole: 'santa' | 'giftee'
      body: string
      createdAt: string
    }>
  } | null
  fromSantaMessages: Array<{
    id: number
    senderRole: 'santa' | 'giftee'
    body: string
    createdAt: string
  }>
  hasDrawnAssignment: boolean
}

export async function getParticipantPortalData(
  accessToken: string
): Promise<ParticipantPortalPayload | null> {
  const db = await getDb()
  const [me] = await db
    .select()
    .from(participants)
    .where(eq(participants.accessToken, accessToken))
    .limit(1)

  if (!me) return null

  const [party] = await db
    .select()
    .from(parties)
    .where(eq(parties.id, me.partyId))
    .limit(1)

  if (!party) return null

  const rosterRows = await db
    .select({
      id: participants.id,
      name: participants.name,
      isOrganizer: participants.isOrganizer,
    })
    .from(participants)
    .where(eq(participants.partyId, party.id))
    .orderBy(asc(participants.id))

  // Strip isClaimedBySanta from the owner's view to preserve the surprise
  const myWishlistRows = await db
    .select({
      id: wishlistItems.id,
      title: wishlistItems.title,
      url: wishlistItems.url,
      priceHint: wishlistItems.priceHint,
      notes: wishlistItems.notes,
      createdAt: wishlistItems.createdAt,
    })
    .from(wishlistItems)
    .where(eq(wishlistItems.participantId, me.id))
    .orderBy(asc(wishlistItems.id))

  let gifteeData: ParticipantPortalPayload['giftee'] = null
  let fromSantaMessages: ParticipantPortalPayload['fromSantaMessages'] = []
  let hasDrawnAssignment = false

  if (party.status === 'drawn') {
    const [asGiver] = await db
      .select()
      .from(assignments)
      .where(and(eq(assignments.partyId, party.id), eq(assignments.giverId, me.id)))
      .limit(1)

    if (asGiver) {
      hasDrawnAssignment = true

      // Only reveal giftee identity and wishlist AFTER the participant breaks the seal
      if (me.revealedAt !== null) {
        const [receiver] = await db
          .select({
            id: participants.id,
            name: participants.name,
          })
          .from(participants)
          .where(eq(participants.id, asGiver.receiverId))
          .limit(1)

        if (receiver) {
          const gifteeWishlistRows = await db
            .select()
            .from(wishlistItems)
            .where(eq(wishlistItems.participantId, receiver.id))
            .orderBy(asc(wishlistItems.id))

          const toGifteeMsgRows = await db
            .select()
            .from(anonymousMessages)
            .where(eq(anonymousMessages.assignmentId, asGiver.id))
            .orderBy(asc(anonymousMessages.id))

          gifteeData = {
            id: receiver.id,
            name: receiver.name,
            wishlist: gifteeWishlistRows.map((item) => ({
              id: item.id,
              title: item.title,
              url: item.url,
              priceHint: item.priceHint,
              notes: item.notes,
              isClaimedBySanta: item.isClaimedBySanta,
            })),
            messages: toGifteeMsgRows.map((m) => ({
              id: m.id,
              senderRole: m.senderRole as 'santa' | 'giftee',
              body: m.body,
              createdAt: m.createdAt.toISOString(),
            })),
          }
        }
      }
    }

    // Anonymous messages FROM whoever is my Secret Santa (never revealing giverId!)
    const [asReceiver] = await db
      .select({ id: assignments.id })
      .from(assignments)
      .where(and(eq(assignments.partyId, party.id), eq(assignments.receiverId, me.id)))
      .limit(1)

    if (asReceiver) {
      const incomingRows = await db
        .select()
        .from(anonymousMessages)
        .where(eq(anonymousMessages.assignmentId, asReceiver.id))
        .orderBy(asc(anonymousMessages.id))

      fromSantaMessages = incomingRows.map((m) => ({
        id: m.id,
        senderRole: m.senderRole as 'santa' | 'giftee',
        body: m.body,
        createdAt: m.createdAt.toISOString(),
      }))
    }
  }

  return {
    party: {
      code: party.code,
      name: party.name,
      organizerName: party.organizerName,
      eventDate: party.eventDate,
      budgetAmount: party.budgetAmount,
      budgetCurrency: party.budgetCurrency,
      location: party.location,
      notes: party.notes,
      drawMode: (party.drawMode === 'manual' ? 'manual' : 'auto') as 'auto' | 'manual',
      status: party.status as 'draft' | 'drawn',
      drawnAt: party.drawnAt ? party.drawnAt.toISOString() : null,
    },
    me: {
      id: me.id,
      name: me.name,
      email: me.email,
      isOrganizer: me.isOrganizer,
      revealedAt: me.revealedAt ? me.revealedAt.toISOString() : null,
      accessToken: me.accessToken,
    },
    roster: rosterRows,
    myWishlist: myWishlistRows.map((item) => ({
      id: item.id,
      title: item.title,
      url: item.url,
      priceHint: item.priceHint,
      notes: item.notes,
      createdAt: item.createdAt.toISOString(),
    })),
    giftee: gifteeData,
    fromSantaMessages,
    hasDrawnAssignment,
  }
}
