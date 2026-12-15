import path from 'node:path'
import { Pool } from 'pg'
import { attachDatabasePool } from '@vercel/functions'
import { drizzle as drizzlePg, type NodePgDatabase } from 'drizzle-orm/node-postgres'
import { drizzle as drizzlePglite } from 'drizzle-orm/pglite'
import * as schema from './schema'
import { BOOTSTRAP_STATEMENTS } from './bootstrap-sql'

export type AppDb = NodePgDatabase<typeof schema>

export type DbMode = 'neon' | 'pglite'

interface DbHolder {
  db: AppDb
  mode: DbMode
  readyPromise: Promise<void>
}

const globalForDb = globalThis as unknown as {
  __santadrawDbHolder?: DbHolder
}

function getConnectionString(): string | null {
  const url = process.env.DATABASE_URL?.trim()
  return url && url.length > 0 ? url : null
}

export function getDbMode(): DbMode {
  return getConnectionString() ? 'neon' : 'pglite'
}

async function initHolder(): Promise<DbHolder> {
  const databaseUrl = getConnectionString()

  if (databaseUrl) {
    // Recommended for Next.js on Vercel Fluid Compute + Neon pooled DATABASE_URL
    const pool = new Pool({
      connectionString: databaseUrl,
      max: 10,
      idleTimeoutMillis: 20_000,
    })
    attachDatabasePool(pool)

    const db = drizzlePg(pool, { schema })
    const readyPromise = (async () => {
      // Fast single-roundtrip check: skip 26+ DDL statements on cold start if schema is already up to date
      const check = await pool.query<{ ready: boolean }>(`
        SELECT (
          to_regclass('public.admin_users') IS NOT NULL
          AND EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema = 'public'
              AND table_name = 'parties'
              AND column_name = 'draw_mode'
          )
        ) AS ready
      `)
      if (check.rows[0]?.ready) {
        return
      }
      for (const stmt of BOOTSTRAP_STATEMENTS) {
        await pool.query(stmt)
      }
    })()
    await readyPromise
    return { db, mode: 'neon', readyPromise }
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'DATABASE_URL is not configured. Run `neon deploy` or set DATABASE_URL in your Vercel environment.'
    )
  }

  // Local development fallback when DATABASE_URL is absent: embedded PostgreSQL via PGlite
  const { PGlite } = await import('@electric-sql/pglite')
  const dataDir = path.join(process.cwd(), '.local-pgdata')
  const pg = new PGlite(dataDir)
  const db = drizzlePglite(pg, { schema }) as unknown as AppDb
  const readyPromise = (async () => {
    for (const stmt of BOOTSTRAP_STATEMENTS) {
      await pg.exec(stmt)
    }
  })()
  await readyPromise
  return { db, mode: 'pglite', readyPromise }
}

let initPromise: Promise<DbHolder> | null = null

// Lazy initialization (safe for Next.js build time when DATABASE_URL is absent; no Proxy wrapper)
export async function getDb(): Promise<AppDb> {
  if (globalForDb.__santadrawDbHolder) {
    await globalForDb.__santadrawDbHolder.readyPromise
    return globalForDb.__santadrawDbHolder.db
  }

  if (!initPromise) {
    initPromise = initHolder()
      .then((holder) => {
        globalForDb.__santadrawDbHolder = holder
        return holder
      })
      .catch((err) => {
        initPromise = null
        throw err
      })
  }

  const holder = await initPromise
  return holder.db
}
