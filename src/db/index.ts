import path from 'node:path'
import { neon } from '@neondatabase/serverless'
import { drizzle as drizzleNeon, type NeonHttpDatabase } from 'drizzle-orm/neon-http'
import { drizzle as drizzlePglite } from 'drizzle-orm/pglite'
import { sql } from 'drizzle-orm'
import * as schema from './schema'
import { BOOTSTRAP_STATEMENTS } from './bootstrap-sql'

export type AppDb = NeonHttpDatabase<typeof schema>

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
    const client = neon(databaseUrl)
    const db = drizzleNeon(client, { schema })
    const readyPromise = (async () => {
      for (const stmt of BOOTSTRAP_STATEMENTS) {
        await db.execute(sql.raw(stmt))
      }
    })()
    await readyPromise
    return { db, mode: 'neon', readyPromise }
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'DATABASE_URL is not configured. Connect Neon Postgres via Vercel Marketplace (`vercel install neon`) or set DATABASE_URL in your environment.'
    )
  }

  // Local development preview fallback: real embedded PostgreSQL via PGlite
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
