import { desc } from 'drizzle-orm'
import { getDb, getDbMode } from '@/db'
import {
  anonymousMessages,
  assignments,
  parties,
  participants,
  wishlistItems,
} from '@/db/schema'
import { isEmailConfigured } from '@/lib/email'

export interface AdminPartyRow {
  id: number
  code: string
  organizerToken: string
  name: string
  organizerName: string
  organizerEmail: string | null
  drawMode: 'auto' | 'manual'
  status: 'draft' | 'drawn'
  eventDate: string | null
  budgetAmount: string | null
  budgetCurrency: string
  location: string | null
  participantCount: number
  emailCount: number
  assignedCount: number
  revealedCount: number
  wishlistCount: number
  messageCount: number
  createdAt: string
  drawnAt: string | null
  participants: Array<{
    id: number
    name: string
    email: string | null
    isOrganizer: boolean
    hasAssignedMatch: boolean
    hasRevealed: boolean
    wishlistCount: number
    accessToken: string
    createdAt: string
  }>
}

export interface AdminOverviewPayload {
  dbMode: 'neon' | 'pglite'
  emailConfigured: boolean
  summary: {
    totalParties: number
    autoParties: number
    manualParties: number
    drawnParties: number
    draftParties: number
    totalParticipants: number
    participantsWithEmail: number
    totalAssignments: number
    totalWishlistItems: number
    totalMessages: number
    partiesLast7Days: number
  }
  parties: AdminPartyRow[]
  recentWishlists: Array<{
    id: number
    title: string
    priceHint: string | null
    participantName: string
    partyName: string
    partyCode: string
    createdAt: string
  }>
}

export async function getAdminOverviewData(): Promise<AdminOverviewPayload> {
  const db = await getDb()

  const [allParties, allParticipants, allAssignments, allWishlists, allMessages] =
    await Promise.all([
      db.select().from(parties).orderBy(desc(parties.createdAt)),
      db.select().from(participants).orderBy(desc(participants.createdAt)),
      db
        .select({
          partyId: assignments.partyId,
          giverId: assignments.giverId,
        })
        .from(assignments),
      db.select().from(wishlistItems).orderBy(desc(wishlistItems.createdAt)),
      db
        .select({
          partyId: anonymousMessages.partyId,
        })
        .from(anonymousMessages),
    ])

  const assignedGiverSet = new Set<number>(allAssignments.map((a) => a.giverId))
  const wishlistCountByParticipant = new Map<number, number>()
  for (const w of allWishlists) {
    wishlistCountByParticipant.set(
      w.participantId,
      (wishlistCountByParticipant.get(w.participantId) ?? 0) + 1
    )
  }

  const messageCountByParty = new Map<number, number>()
  for (const m of allMessages) {
    messageCountByParty.set(m.partyId, (messageCountByParty.get(m.partyId) ?? 0) + 1)
  }

  const participantsByParty = new Map<number, typeof allParticipants>()
  const participantById = new Map<number, (typeof allParticipants)[number]>()
  for (const p of allParticipants) {
    participantById.set(p.id, p)
    const list = participantsByParty.get(p.partyId) ?? []
    list.push(p)
    participantsByParty.set(p.partyId, list)
  }

  const partyById = new Map<number, (typeof allParties)[number]>()
  for (const party of allParties) {
    partyById.set(party.id, party)
  }

  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000
  let autoParties = 0
  let manualParties = 0
  let drawnParties = 0
  let draftParties = 0
  let partiesLast7Days = 0

  const partyRows: AdminPartyRow[] = allParties.map((party) => {
    const drawMode = party.drawMode === 'manual' ? 'manual' : 'auto'
    const status = party.status === 'drawn' ? 'drawn' : 'draft'
    if (drawMode === 'manual') manualParties += 1
    else autoParties += 1
    if (status === 'drawn') drawnParties += 1
    else draftParties += 1
    if (party.createdAt.getTime() >= sevenDaysAgo) partiesLast7Days += 1

    const members = (participantsByParty.get(party.id) ?? []).sort((a, b) => a.id - b.id)
    let emailCount = 0
    let assignedCount = 0
    let revealedCount = 0
    let partyWishlistCount = 0

    const mappedMembers = members.map((m) => {
      const hasAssignedMatch = assignedGiverSet.has(m.id)
      const hasRevealed = m.revealedAt !== null
      const wCount = wishlistCountByParticipant.get(m.id) ?? 0
      if (m.email) emailCount += 1
      if (hasAssignedMatch) assignedCount += 1
      if (hasRevealed) revealedCount += 1
      partyWishlistCount += wCount

      return {
        id: m.id,
        name: m.name,
        email: m.email,
        isOrganizer: m.isOrganizer,
        hasAssignedMatch,
        hasRevealed,
        wishlistCount: wCount,
        accessToken: m.accessToken,
        createdAt: m.createdAt.toISOString(),
      }
    })

    return {
      id: party.id,
      code: party.code,
      organizerToken: party.organizerToken,
      name: party.name,
      organizerName: party.organizerName,
      organizerEmail: party.organizerEmail,
      drawMode,
      status,
      eventDate: party.eventDate,
      budgetAmount: party.budgetAmount,
      budgetCurrency: party.budgetCurrency,
      location: party.location,
      participantCount: members.length,
      emailCount,
      assignedCount,
      revealedCount,
      wishlistCount: partyWishlistCount,
      messageCount: messageCountByParty.get(party.id) ?? 0,
      createdAt: party.createdAt.toISOString(),
      drawnAt: party.drawnAt ? party.drawnAt.toISOString() : null,
      participants: mappedMembers,
    }
  })

  const recentWishlists = allWishlists.slice(0, 20).map((w) => {
    const person = participantById.get(w.participantId)
    const party = person ? partyById.get(person.partyId) : undefined
    return {
      id: w.id,
      title: w.title,
      priceHint: w.priceHint,
      participantName: person?.name ?? 'Unknown',
      partyName: party?.name ?? 'Unknown Party',
      partyCode: party?.code ?? '-',
      createdAt: w.createdAt.toISOString(),
    }
  })

  return {
    dbMode: getDbMode(),
    emailConfigured: isEmailConfigured(),
    summary: {
      totalParties: allParties.length,
      autoParties,
      manualParties,
      drawnParties,
      draftParties,
      totalParticipants: allParticipants.length,
      participantsWithEmail: allParticipants.filter((p) => Boolean(p.email)).length,
      totalAssignments: allAssignments.length,
      totalWishlistItems: allWishlists.length,
      totalMessages: allMessages.length,
      partiesLast7Days,
    },
    parties: partyRows,
    recentWishlists,
  }
}
