import { NextResponse } from 'next/server'
import { getAdminSession } from '@/lib/admin-auth'
import { getAdminOverviewData } from '@/lib/admin-service'

export async function GET() {
  try {
    const session = await getAdminSession()
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const data = await getAdminOverviewData()
    return NextResponse.json({
      admin: { email: session.email, role: session.role },
      ...data,
    })
  } catch (err) {
    console.error('[GET /api/admin/overview] Error:', err)
    return NextResponse.json({ error: 'Failed to load admin overview' }, { status: 500 })
  }
}
