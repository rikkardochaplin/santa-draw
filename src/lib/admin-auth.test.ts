import { describe, it, expect } from 'vitest'
import {
  hashPassword,
  verifyPassword,
  signAdminSession,
  verifyAdminSessionToken,
} from './admin-auth'

describe('admin auth utilities', () => {
  it('hashes and verifies passwords with scrypt', () => {
    const hash = hashPassword('Kardokardo12345')
    expect(hash.startsWith('scrypt:')).toBe(true)
    expect(verifyPassword('Kardokardo12345', hash)).toBe(true)
    expect(verifyPassword('wrong-password', hash)).toBe(false)
  })

  it('signs and verifies admin session tokens', () => {
    const token = signAdminSession({
      sub: 1,
      email: 'rikkardochaplin@gmail.com',
      role: 'superadmin',
    })
    const payload = verifyAdminSessionToken(token)
    expect(payload).not.toBeNull()
    expect(payload?.email).toBe('rikkardochaplin@gmail.com')
    expect(payload?.role).toBe('superadmin')
  })

  it('rejects tampered session tokens', () => {
    const token = signAdminSession({
      sub: 1,
      email: 'rikkardochaplin@gmail.com',
      role: 'superadmin',
    })
    const tampered = `${token.slice(0, -4)}AAAA`
    expect(verifyAdminSessionToken(tampered)).toBeNull()
    expect(verifyAdminSessionToken('invalid')).toBeNull()
    expect(verifyAdminSessionToken(null)).toBeNull()
  })
})
