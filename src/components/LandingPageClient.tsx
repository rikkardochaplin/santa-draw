'use client'

import { useMemo } from 'react'
import { Lock, Snowflake } from 'lucide-react'
import { Navbar } from '@/components/Navbar'
import { PartyBuilderForm } from '@/components/PartyBuilderForm'
import { GiftFinderSection } from '@/components/GiftFinderSection'
import { RecentPartiesSection } from '@/components/RecentPartiesSection'
import {
  FairyGarland,
  HolidayVignette,
  PineDivider,
} from '@/components/FestiveDecorations'
import { useLocale } from '@/components/LocaleProvider'

function getDaysUntilChristmas(): number {
  const now = new Date()
  const year = now.getFullYear()
  const todayUtc = Date.UTC(year, now.getMonth(), now.getDate())
  let targetUtc = Date.UTC(year, 11, 25) // Dec 25
  if (todayUtc > targetUtc) {
    targetUtc = Date.UTC(year + 1, 11, 25)
  }
  return Math.round((targetUtc - todayUtc) / (1000 * 60 * 60 * 24))
}

export function LandingPageClient() {
  const { locale, t } = useLocale()
  const daysToChristmas = useMemo(() => getDaysUntilChristmas(), [])

  const countdownLabel =
    daysToChristmas === 0
      ? locale === 'id'
        ? 'Selamat Hari Natal!'
        : 'Merry Christmas!'
      : locale === 'id'
        ? `${daysToChristmas} hari menuju Natal`
        : `${daysToChristmas} days until Christmas`

  return (
    <div className="relative flex min-h-screen flex-col">
      <Navbar />

      <main className="relative z-10 flex-1">
        {/* Handcrafted Festive String-Light & Pine Garland */}
        <FairyGarland className="-mb-2 bg-gradient-to-b from-pine-soft/45 to-transparent" />

        {/* Hero + Immediate Exchange Builder */}
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6 sm:pt-10 lg:px-8 lg:pb-24">
          <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Editorial Copy Column */}
            <div className="lg:col-span-5 lg:pt-2">
              <div className="flex flex-wrap items-center gap-2">
                <p className="inline-flex items-center gap-1.5 rounded-full border border-crimson/20 bg-crimson-soft/80 px-3 py-1 text-xs font-semibold tracking-wide text-crimson">
                  <Snowflake className="h-3.5 w-3.5" />
                  <span>{countdownLabel}</span>
                </p>
                <span className="text-xs font-medium text-muted">
                  {t.hero.eyebrow}
                </span>
              </div>

              <h1 className="mt-5 font-serif text-4xl font-semibold leading-[1.08] tracking-tight text-ink sm:text-5xl">
                {t.hero.title}
              </h1>

              <p className="mt-4 text-base leading-relaxed text-muted">
                {t.hero.subtitle}
              </p>

              {/* Cozy Scandinavian Holiday Vignette */}
              <HolidayVignette className="mt-6" />

              {/* Editorial Numbered Steps */}
              <ol className="mt-6 space-y-3.5 border-t border-line pt-5">
                {[
                  { num: '01', title: t.hero.step1Title, desc: t.hero.step1Desc },
                  { num: '02', title: t.hero.step2Title, desc: t.hero.step2Desc },
                  { num: '03', title: t.hero.step3Title, desc: t.hero.step3Desc },
                ].map((item) => (
                  <li key={item.num} className="flex items-start gap-3.5">
                    <span className="mt-0.5 font-mono text-xs font-semibold text-brass">
                      {item.num}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-ink">{item.title}</p>
                      <p className="mt-0.5 text-sm text-muted">{item.desc}</p>
                    </div>
                  </li>
                ))}
              </ol>

              <div className="mt-6 flex items-center gap-2 text-xs text-muted">
                <Lock className="h-3.5 w-3.5 shrink-0 text-pine" />
                <span>{t.hero.trustNote}</span>
              </div>
            </div>

            {/* Interactive Setup Card */}
            <div className="lg:col-span-7">
              <PartyBuilderForm />
            </div>
          </div>
        </section>

        {/* How It Works — Quiet Editorial Hairline Grid */}
        <section id="how-it-works" className="border-y border-line bg-surface/80 py-16 sm:py-20 scroll-mt-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-pine">
                {t.howItWorks.eyebrow}
              </p>
              <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                {t.howItWorks.title}
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-x-8 gap-y-8 border-t border-line pt-8 sm:grid-cols-2 lg:grid-cols-4">
              {t.howItWorks.items.map((item) => (
                <div key={item.num} className="space-y-2.5">
                  <span className="font-mono text-xs font-semibold text-crimson">
                    {item.num}
                  </span>
                  <h3 className="font-serif text-lg font-semibold leading-snug text-ink">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Gift Ideas Finder */}
        <section id="gift-ideas" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8 scroll-mt-20">
          <GiftFinderSection />
        </section>

        <PineDivider className="mb-10" />

        {/* Recent Parties & Find Link */}
        <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6 lg:px-8">
          <RecentPartiesSection />
        </section>
      </main>

      <footer className="relative z-10 border-t border-line bg-surface/75">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-3 px-4 py-8 text-xs text-muted sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <p>{t.footer.tagline}</p>
          <p className="font-mono">{t.footer.note}</p>
        </div>
      </footer>
    </div>
  )
}
