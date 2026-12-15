import Link from 'next/link'
import { Navbar } from '@/components/Navbar'

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar compact />
      <main className="mx-auto flex max-w-xl flex-1 flex-col items-center justify-center px-4 py-20 text-center">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-crimson">
          404 · Link Not Found
        </p>
        <h1 className="mt-3 font-serif text-4xl font-semibold text-ink">
          We couldn&apos;t find that exchange.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          The organizer or participant link may be incomplete, or the party was deleted. Double-check the URL you received, or start a fresh Secret Santa exchange.
        </p>
        <Link
          href="/"
          className="mt-7 inline-flex h-11 items-center justify-center rounded-lg bg-crimson px-5 text-sm font-semibold text-white transition-colors hover:bg-crimson-hover"
        >
          Back to SantaDraw
        </Link>
      </main>
    </div>
  )
}
