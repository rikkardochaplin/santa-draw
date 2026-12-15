import crypto from 'node:crypto'

export interface ExclusionPair {
  giverId: number
  excludedReceiverId: number
}

export interface DrawAssignment {
  giverId: number
  receiverId: number
}

function cryptoShuffle<T>(items: T[], randomIntFn?: (max: number) => number): T[] {
  const arr = [...items]
  const randInt = randomIntFn ?? ((max: number) => crypto.randomInt(max))
  for (let i = arr.length - 1; i > 0; i--) {
    const j = randInt(i + 1)
    const tmp = arr[i]
    arr[i] = arr[j]
    arr[j] = tmp
  }
  return arr
}

/**
 * Generates a valid Secret Santa derangement respecting all exclusion rules.
 * Uses randomized Minimum-Remaining-Values (MRV) backtracking with forward checking
 * so it reliably finds a valid assignment even under dense couple/team exclusions,
 * and quickly detects mathematically impossible constraint sets.
 */
export function generateSecretSantaDraw(
  participantIds: readonly number[],
  exclusions: readonly ExclusionPair[],
  randomIntFn?: (max: number) => number
): DrawAssignment[] | null {
  const uniqueIds = Array.from(new Set(participantIds))
  const n = uniqueIds.length
  if (n < 3) return null

  const forbidden = new Map<number, Set<number>>()
  for (const id of uniqueIds) {
    forbidden.set(id, new Set([id])) // Never draw yourself
  }
  for (const ex of exclusions) {
    forbidden.get(ex.giverId)?.add(ex.excludedReceiverId)
  }

  // Precompute randomized candidate lists for each giver
  const candidates = new Map<number, number[]>()
  for (const giverId of uniqueIds) {
    const blocked = forbidden.get(giverId)!
    const allowed = uniqueIds.filter((receiverId) => !blocked.has(receiverId))
    if (allowed.length === 0) return null
    candidates.set(giverId, cryptoShuffle(allowed, randomIntFn))
  }

  // Quick necessary check: every receiver must have at least one valid giver
  for (const receiverId of uniqueIds) {
    const hasGiver = uniqueIds.some((giverId) => !forbidden.get(giverId)!.has(receiverId))
    if (!hasGiver) return null
  }

  const assigned = new Map<number, number>()
  const usedReceivers = new Set<number>()
  const unassignedGivers = new Set<number>(cryptoShuffle(uniqueIds, randomIntFn))

  let steps = 0
  const maxSteps = 250_000

  function backtrack(): boolean {
    if (unassignedGivers.size === 0) return true
    if (++steps > maxSteps) return false

    // Pick the unassigned giver with the fewest currently available receivers (MRV heuristic)
    let bestGiver = -1
    let bestOptions: number[] = []
    let bestCount = Infinity

    for (const giverId of unassignedGivers) {
      const options: number[] = []
      for (const candidate of candidates.get(giverId)!) {
        if (!usedReceivers.has(candidate)) {
          options.push(candidate)
        }
      }
      if (options.length === 0) return false
      if (options.length < bestCount) {
        bestCount = options.length
        bestGiver = giverId
        bestOptions = options
        if (bestCount === 1) break
      }
    }

    unassignedGivers.delete(bestGiver)

    for (const receiverId of bestOptions) {
      assigned.set(bestGiver, receiverId)
      usedReceivers.add(receiverId)

      // Forward check: ensure every remaining unused receiver can still be drawn by someone
      let deadEnd = false
      for (const candidateReceiver of uniqueIds) {
        if (usedReceivers.has(candidateReceiver)) continue
        let reachable = false
        for (const remainingGiver of unassignedGivers) {
          if (!forbidden.get(remainingGiver)!.has(candidateReceiver)) {
            reachable = true
            break
          }
        }
        if (!reachable) {
          deadEnd = true
          break
        }
      }

      if (!deadEnd && backtrack()) {
        return true
      }

      assigned.delete(bestGiver)
      usedReceivers.delete(receiverId)
    }

    unassignedGivers.add(bestGiver)
    return false
  }

  if (!backtrack()) return null

  return uniqueIds.map((giverId) => ({
    giverId,
    receiverId: assigned.get(giverId)!,
  }))
}

export function checkSolvability(
  participantIds: readonly number[],
  exclusions: readonly ExclusionPair[]
): { solvable: boolean; reason?: 'min_participants' | 'impossible_exclusions' } {
  const uniqueIds = Array.from(new Set(participantIds))
  if (uniqueIds.length < 3) {
    return { solvable: false, reason: 'min_participants' }
  }
  const result = generateSecretSantaDraw(uniqueIds, exclusions)
  if (!result) {
    return { solvable: false, reason: 'impossible_exclusions' }
  }
  return { solvable: true }
}
