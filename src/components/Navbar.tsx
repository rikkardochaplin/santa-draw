'use client'

import Link from 'next/link'
import { Snowflake } from 'lucide-react'
import { BrandMark } from '@/components/BrandMark'
import { useLocale } from '@/components/LocaleProvider'
import { useFestive } from '@/components/FestiveProvider'
import { cn } from '@/lib/utils'

interface NavbarProps {
  compact?: boolean
}

export function Navbar({ compact = false }: NavbarProps) {
  const { locale, setLocale, t } = useLocale()
  const { snowEnabled, toggleSnow } = useFestive()

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas/92 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="group inline-flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson focus-visible:ring-offset-2 focus-visible:ring-offset-canvas rounded-md"
        >
          <BrandMark className="transition-transform duration-200 group-hover:-rotate-3" />
          <span className="font-serif text-xl font-semibold tracking-tight text-ink">
            {t.brand}
          </span>
        </Link>

        {!compact && (
          <nav className="hidden items-center gap-7 md:flex" aria-label="Primary">
            <a
              href="#how-it-works"
              className="text-sm font-medium text-muted transition-colors hover:text-ink"
            >
              {t.nav.howItWorks}
            </a>
            <a
              href="#gift-ideas"
              className="text-sm font-medium text-muted transition-colors hover:text-ink"
            >
              {t.nav.giftFinder}
            </a>
            <a
              href="#find-party"
              className="text-sm font-medium text-muted transition-colors hover:text-ink"
            >
              {t.nav.findParty}
            </a>
          </nav>
        )}

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggleSnow}
            aria-pressed={snowEnabled}
            title={
              locale === 'id'
                ? snowEnabled
                  ? 'Matikan animasi salju'
                  : 'Nyalakan animasi salju'
                : snowEnabled
                  ? 'Pause snowfall'
                  : 'Turn on snowfall'
            }
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer',
              snowEnabled
                ? 'border-pine/25 bg-pine-soft text-pine'
                : 'border-line bg-surface text-muted hover:text-ink'
            )}
          >
            <Snowflake className={cn('h-3.5 w-3.5', snowEnabled && 'animate-[spin_9s_linear_infinite]')} />
            <span className="hidden sm:inline">
              {locale === 'id' ? 'Salju' : 'Snow'}
            </span>
          </button>

          <div
            className="inline-flex items-center rounded-full border border-line bg-surface p-0.5 text-xs font-medium"
            role="group"
            aria-label="Language"
          >
            <button
              type="button"
              onClick={() => setLocale('en')}
              className={cn(
                'rounded-full px-2.5 py-1 transition-colors cursor-pointer',
                locale === 'en'
                  ? 'bg-ink text-surface'
                  : 'text-muted hover:text-ink'
              )}
              aria-pressed={locale === 'en'}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLocale('id')}
              className={cn(
                'rounded-full px-2.5 py-1 transition-colors cursor-pointer',
                locale === 'id'
                  ? 'bg-ink text-surface'
                  : 'text-muted hover:text-ink'
              )}
              aria-pressed={locale === 'id'}
            >
              ID
            </button>
          </div>

          {compact ? (
            <Link
              href="/"
              className="hidden sm:inline-flex items-center rounded-lg border border-line bg-surface px-3.5 py-1.5 text-sm font-medium text-ink transition-colors hover:bg-recessed"
            >
              {t.nav.startNew}
            </Link>
          ) : (
            <a
              href="#create-exchange"
              className="hidden sm:inline-flex items-center rounded-lg bg-crimson px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-crimson-hover"
            >
              {t.nav.startNew}
            </a>
          )}
        </div>
      </div>
    </header>
  )
}
