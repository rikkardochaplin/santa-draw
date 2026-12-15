export interface RecentPartyRecord {
  name: string
  code: string
  organizerToken: string
  participantToken?: string
  status: 'draft' | 'drawn'
  participantCount: number
  savedAt: string
}

const STORAGE_KEY = 'santadraw_recent_parties_v1'

export function getRecentParties(): RecentPartyRecord[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveRecentParty(record: RecentPartyRecord): void {
  if (typeof window === 'undefined') return
  try {
    const existing = getRecentParties().filter((p) => p.organizerToken !== record.organizerToken)
    const next = [record, ...existing].slice(0, 8)
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Ignore storage quota / private mode errors
  }
}

export function removeRecentParty(organizerToken: string): void {
  if (typeof window === 'undefined') return
  try {
    const next = getRecentParties().filter((p) => p.organizerToken !== organizerToken)
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Ignore
  }
}
