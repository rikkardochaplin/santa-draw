import { describe, expect, it } from 'vitest'
import { generatePartyCode, generateSecretToken, sanitizeOptionalUrl } from './security'
import { checkClientSolvability } from './solvability-client'

describe('Security & Client Solvability', () => {
  it('generates high-entropy tokens and readable party codes', () => {
    const token = generateSecretToken(24)
    expect(token.length).toBeGreaterThanOrEqual(30)
    expect(generatePartyCode()).toMatch(/^NOEL-[A-Z2-9]{4}$/)
  })

  it('sanitizes wishlist URLs and blocks unsafe schemes', () => {
    expect(sanitizeOptionalUrl('https://tokopedia.com/item')).toBe('https://tokopedia.com/item')
    expect(sanitizeOptionalUrl('tokopedia.com/coffee')).toBe('https://tokopedia.com/coffee')
    expect(sanitizeOptionalUrl('javascript:alert(1)')).toBeNull()
    expect(sanitizeOptionalUrl('data:text/html,<script>alert(1)</script>')).toBeNull()
    expect(sanitizeOptionalUrl('   ')).toBeNull()
  })

  it('detects solvable and unsolvable exclusion sets accurately', () => {
    expect(checkClientSolvability(3, [])).toBe(true)
    expect(
      checkClientSolvability(3, [
        { giverIndex: 0, excludedReceiverIndex: 1 },
        { giverIndex: 0, excludedReceiverIndex: 2 },
      ])
    ).toBe(false)
    expect(
      checkClientSolvability(4, [
        { giverIndex: 0, excludedReceiverIndex: 1 },
        { giverIndex: 1, excludedReceiverIndex: 0 },
        { giverIndex: 2, excludedReceiverIndex: 3 },
        { giverIndex: 3, excludedReceiverIndex: 2 },
      ])
    ).toBe(true)
  })
})
