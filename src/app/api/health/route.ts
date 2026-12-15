import { NextResponse } from 'next/server'
import { sql } from 'drizzle-orm'
import { getDb, getDbMode } from '@/db'

export async function GET() {
  try {
    const db = await getDb()
    await db.execute(sql`SELECT 1`)
    return NextResponse.json({
      ok: true,
      database: getDbMode(),
      timestamp: new Date().toISOString(),
    })
  } catch (err) {
    console.error('[GET /api/health] Error:', err)
    return NextResponse.json(
      { ok: false, error: 'Database connection failed' },
      { status: 500 }
    )
  }
}
