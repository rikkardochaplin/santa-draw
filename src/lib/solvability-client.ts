export interface ClientExclusionPair {
  giverIndex: number
  excludedReceiverIndex: number
}

/**
 * Browser-safe exact solvability check (MRV backtracking) so the UI can warn
 * immediately when exclusion rules leave no valid Secret Santa assignment.
 */
export function checkClientSolvability(
  count: number,
  exclusions: readonly ClientExclusionPair[]
): boolean {
  if (count < 3) return false

  const forbidden: Set<number>[] = Array.from({ length: count }, (_, i) => new Set([i]))
  for (const ex of exclusions) {
    if (ex.giverIndex >= 0 && ex.giverIndex < count && ex.excludedReceiverIndex >= 0 && ex.excludedReceiverIndex < count) {
      forbidden[ex.giverIndex].add(ex.excludedReceiverIndex)
    }
  }

  for (let i = 0; i < count; i++) {
    if (forbidden[i].size >= count) return false
  }

  const used = new Uint8Array(count)
  const done = new Uint8Array(count)
  let steps = 0

  function backtrack(assignedCount: number): boolean {
    if (assignedCount === count) return true
    if (++steps > 80_000) return false

    let bestGiver = -1
    let bestOptions: number[] = []
    let bestLen = Infinity

    for (let g = 0; g < count; g++) {
      if (done[g]) continue
      const opts: number[] = []
      for (let r = 0; r < count; r++) {
        if (!used[r] && !forbidden[g].has(r)) {
          opts.push(r)
        }
      }
      if (opts.length === 0) return false
      if (opts.length < bestLen) {
        bestLen = opts.length
        bestGiver = g
        bestOptions = opts
        if (bestLen === 1) break
      }
    }

    done[bestGiver] = 1
    for (const r of bestOptions) {
      used[r] = 1
      if (backtrack(assignedCount + 1)) return true
      used[r] = 0
    }
    done[bestGiver] = 0
    return false
  }

  return backtrack(0)
}
