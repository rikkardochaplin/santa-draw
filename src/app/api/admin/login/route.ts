import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import {
  ADMIN_SESSION_COOKIE,
  authenticateAdmin,
  getAdminCookieOptions,
  signAdminSession,
} from '@/lib/admin-auth'

const loginSchema = z.object({
  email: z.string().trim().email('Email tidak valid'),
  password: z.string().min(1, 'Password wajib diisi'),
})

export async function POST(request: NextRequest) {
  try {
    const json = await request.json()
    const parsed = loginSchema.safeParse(json)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Masukkan email dan password yang valid.' },
        { status: 400 }
      )
    }

    const admin = await authenticateAdmin(parsed.data.email, parsed.data.password)
    if (!admin) {
      return NextResponse.json(
        { error: 'Email atau password salah.' },
        { status: 401 }
      )
    }

    const token = signAdminSession({
      sub: admin.id,
      email: admin.email,
      role: admin.role,
    })

    const response = NextResponse.json({
      authenticated: true,
      admin: {
        email: admin.email,
        role: admin.role,
      },
    })
    response.cookies.set(ADMIN_SESSION_COOKIE, token, getAdminCookieOptions())
    return response
  } catch (err) {
    console.error('[POST /api/admin/login] Error:', err)
    return NextResponse.json({ error: 'Gagal login admin.' }, { status: 500 })
  }
}
