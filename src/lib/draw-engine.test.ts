import { describe, expect, it } from 'vitest'
import { checkSolvability, generateSecretSantaDraw } from './draw-engine'

describe('Secret Santa Draw Engine', () => {
  it('rejects groups with fewer than 3 participants', () => {
    expect(generateSecretSantaDraw([], [])).toBeNull()
    expect(generateSecretSantaDraw([1], [])).toBeNull()
    expect(generateSecretSantaDraw([1, 2], [])).toBeNull()
    expect(checkSolvability([1, 2], [])).toEqual({
      solvable: false,
      reason: 'min_participants',
    })
  })

  it('produces a valid bijective derangement for 3 participants', () => {
    const ids = [1, 2, 3]
    const result = generateSecretSantaDraw(ids, [])
    expect(result).not.toBeNull()
    expect(result).toHaveLength(3)

    const receivers = new Set(result!.map((a) => a.receiverId))
    expect(receivers.size).toBe(3)
    for (const pair of result!) {
      expect(pair.giverId).not.toBe(pair.receiverId)
    }
  })

  it('respects mutual couple exclusions in a 10-person group', () => {
    const ids = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
    const couples: [number, number][] = [
      [1, 2],
      [3, 4],
      [5, 6],
      [7, 8],
      [9, 10],
    ]
    const exclusions = couples.flatMap(([a, b]) => [
      { giverId: a, excludedReceiverId: b },
      { giverId: b, excludedReceiverId: a },
    ])

    for (let trial = 0; trial < 25; trial++) {
      const result = generateSecretSantaDraw(ids, exclusions)
      expect(result).not.toBeNull()
      expect(result).toHaveLength(10)

      const receiverSet = new Set(result!.map((r) => r.receiverId))
      expect(receiverSet.size).toBe(10)

      for (const pair of result!) {
        expect(pair.giverId).not.toBe(pair.receiverId)
        const forbidden = exclusions.some(
          (ex) => ex.giverId === pair.giverId && ex.excludedReceiverId === pair.receiverId
        )
        expect(forbidden).toBe(false)
      }
    }
  })

  it('finds the unique valid cycle under tight directional constraints', () => {
    const ids = [1, 2, 3]
    // 1 cannot draw 2, 2 cannot draw 3, 3 cannot draw 1 -> unique valid draw is 1->3, 3->2, 2->1
    const exclusions = [
      { giverId: 1, excludedReceiverId: 2 },
      { giverId: 2, excludedReceiverId: 3 },
      { giverId: 3, excludedReceiverId: 1 },
    ]
    const result = generateSecretSantaDraw(ids, exclusions)
    expect(result).toEqual([
      { giverId: 1, receiverId: 3 },
      { giverId: 2, receiverId: 1 },
      { giverId: 3, receiverId: 2 },
    ])
  })

  it('detects impossible exclusion rules cleanly', () => {
    const ids = [1, 2, 3]
    const exclusions = [
      { giverId: 1, excludedReceiverId: 2 },
      { giverId: 1, excludedReceiverId: 3 },
    ]
    expect(generateSecretSantaDraw(ids, exclusions)).toBeNull()
    expect(checkSolvability(ids, exclusions)).toEqual({
      solvable: false,
      reason: 'impossible_exclusions',
    })
  })

  it('handles 50 participants with dense exclusions quickly', () => {
    const ids = Array.from({ length: 50 }, (_, i) => i + 1)
    const exclusions = []
    for (let i = 1; i <= 50; i += 2) {
      exclusions.push({ giverId: i, excludedReceiverId: i + 1 })
      exclusions.push({ giverId: i + 1, excludedReceiverId: i })
    }
    const start = Date.now()
    const result = generateSecretSantaDraw(ids, exclusions)
    const elapsedMs = Date.now() - start
    expect(result).not.toBeNull()
    expect(result).toHaveLength(50)
    expect(elapsedMs).toBeLessThan(200)
  })
})
