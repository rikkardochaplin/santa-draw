import crypto from 'node:crypto'
import { cookies } from 'next/headers'
import { eq } from 'drizzle-orm'
import { getDb } from '@/db'
import { adminUsers } from '@/db/schema'

export const ADMIN_SESSION_COOKIE = 'santadraw_admin_session'
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7 // 7 days

const DEFAULT_SUPERADMIN_EMAIL = 'rikkardochaplin@gmail.com'
const DEFAULT_SUPERADMIN_PASSWORD = process.env.ADMIN_DEFAULT_PASSWORD || 'Kardokardo12345'

export interface AdminSessionPayload {
  sub: number
  email: string
  role: string
  exp: number
}

function getSessionSecret(): string {
  const envSecret =
    process.env.ADMIN_SESSION_SECRET?.trim() ||
    process.env.DATABASE_URL?.trim() ||
    'santadraw-local-admin-secret-key-change-in-prod'
  return crypto.createHash('sha256').update(envSecret).digest('hex')
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex')
  const derived = crypto.scryptSync(password, salt, 64).toString('hex')
  return `scrypt:${salt}:${derived}`
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':')
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false
  const [, salt, keyHex] = parts
  const derived = crypto.scryptSync(password, salt, 64)
  const expected = Buffer.from(keyHex, 'hex')
  if (derived.length !== expected.length) return false
  return crypto.timingSafeEqual(derived, expected)
}

export function signAdminSession(payload: Omit<AdminSessionPayload, 'exp'>): string {
  const fullPayload: AdminSessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  }
  const encoded = Buffer.from(JSON.stringify(fullPayload), 'utf8').toString('base64url')
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url')
  return `${encoded}.${sig}`
}

export function verifyAdminSessionToken(token: string | undefined | null): AdminSessionPayload | null {
  if (!token) return null
  const dotIdx = token.indexOf('.')
  if (dotIdx <= 0) return null

  const encoded = token.slice(0, dotIdx)
  const sig = token.slice(dotIdx + 1)
  if (!encoded || !sig) return null

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url')

  const sigBuf = Buffer.from(sig, 'utf8')
  const expectedBuf = Buffer.from(expectedSig, 'utf8')
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as AdminSessionPayload
    if (!parsed || typeof parsed.sub !== 'number' || typeof parsed.email !== 'string') {
      return null
    }
    if (typeof parsed.exp !== 'number' || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null
    }
    return parsed
  } catch {
    return null
  }
}

let superAdminSeeded = false

/**
 * Ensures the default superadmin account exists in `admin_users`.
 * Uses lowercase normalized email and scrypt-hashed password.
 */
export async function ensureSuperAdminSeeded(): Promise<void> {
  if (superAdminSeeded) return
  const db = await getDb()
  const email = (process.env.ADMIN_EMAIL?.trim() || DEFAULT_SUPERADMIN_EMAIL).toLowerCase()
  const [existing] = await db
    .select({ id: adminUsers.id })
    .from(adminUsers)
    .where(eq(adminUsers.email, email))
    .limit(1)

  if (!existing) {
    await db
      .insert(adminUsers)
      .values({
        email,
        passwordHash: hashPassword(DEFAULT_SUPERADMIN_PASSWORD),
        role: 'superadmin',
      })
      .onConflictDoNothing()
  }
  superAdminSeeded = true
}

export async function authenticateAdmin(
  rawEmail: string,
  password: string
): Promise<{ id: number; email: string; role: string } | null> {
  await ensureSuperAdminSeeded()
  const email = rawEmail.trim().toLowerCase()
  if (!email || !password) return null

  const db = await getDb()
  const [admin] = await db
    .select()
    .from(adminUsers)
    .where(eq(adminUsers.email, email))
    .limit(1)

  if (!admin) return null
  if (!verifyPassword(password, admin.passwordHash)) return null

  await db
    .update(adminUsers)
    .set({ lastLoginAt: new Date() })
    .where(eq(adminUsers.id, admin.id))

  return {
    id: admin.id,
    email: admin.email,
    role: admin.role,
  }
}

export async function getAdminSession(): Promise<AdminSessionPayload | null> {
  const cookieStore = await cookies()
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value
  return verifyAdminSessionToken(token)
}

export function getAdminCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  }
}
