import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { isEmailConfigured, sendWishlistEmail } from './email'

describe('email notification service', () => {
  const originalEnv = { ...process.env }

  beforeEach(() => {
    delete process.env.GMAIL_USER
    delete process.env.GMAIL_APP_PASSWORD
    delete process.env.SMTP_HOST
    delete process.env.SMTP_USER
    delete process.env.SMTP_PASS
  })

  afterEach(() => {
    process.env = { ...originalEnv }
    vi.restoreAllMocks()
  })

  it('reports not configured when SMTP env vars are missing', () => {
    expect(isEmailConfigured()).toBe(false)
  })

  it('reports configured when GMAIL_USER and GMAIL_APP_PASSWORD are set', () => {
    process.env.GMAIL_USER = 'santa@gmail.com'
    process.env.GMAIL_APP_PASSWORD = 'abcd efgh ijkl mnop'
    expect(isEmailConfigured()).toBe(true)
  })

  it('falls back to console preview mode when SMTP is not configured', async () => {
    const infoSpy = vi.spyOn(console, 'info').mockImplementation(() => {})

    const result = await sendWishlistEmail({
      toEmail: 'santa@example.com',
      santaName: 'Budi',
      gifteeName: 'Siti',
      partyName: 'Kantor Secret Santa',
      partyCode: 'SNTA-1234',
      portalUrl: 'http://localhost:3000/p/secret-token',
      reason: 'item_added',
      highlightItem: {
        title: 'Tumbler Corkcicle',
        url: 'https://example.com/tumbler',
        priceHint: 'Rp 250rb',
        notes: 'Warna sage green',
      },
      allItems: [
        {
          title: 'Tumbler Corkcicle',
          url: 'https://example.com/tumbler',
          priceHint: 'Rp 250rb',
          notes: 'Warna sage green',
        },
      ],
    })

    expect(result).toEqual({ sent: false, mode: 'console' })
    expect(infoSpy).toHaveBeenCalledOnce()
    expect(infoSpy.mock.calls[0]?.[0]).toContain('Tumbler Corkcicle')
    expect(infoSpy.mock.calls[0]?.[0]).toContain('santa@example.com')
  })

  it('skips sending when wishlist is empty', async () => {
    const result = await sendWishlistEmail({
      toEmail: 'santa@example.com',
      santaName: 'Budi',
      gifteeName: 'Siti',
      partyName: 'Kantor Secret Santa',
      partyCode: 'SNTA-1234',
      portalUrl: null,
      reason: 'manual_linked',
      allItems: [],
    })

    expect(result).toEqual({ sent: false, mode: 'skipped' })
  })
})
