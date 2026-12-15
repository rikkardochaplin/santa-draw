'use client'

import { useMemo, useState } from 'react'
import { Check, Copy, Plus } from 'lucide-react'
import { useLocale } from '@/components/LocaleProvider'
import {
  BUDGET_TIERS,
  GIFT_CATEGORIES,
  GIFT_IDEAS,
  type BudgetTier,
  type GiftCategory,
  type GiftIdea,
} from '@/lib/gift-ideas'
import { cn } from '@/lib/utils'

interface GiftFinderSectionProps {
  compact?: boolean
  onSelectIdea?: (idea: { title: string; priceHint: string; notes: string }) => void
}

export function GiftFinderSection({ compact = false, onSelectIdea }: GiftFinderSectionProps) {
  const { locale, t } = useLocale()
  const [category, setCategory] = useState<GiftCategory | 'all'>('all')
  const [tier, setTier] = useState<BudgetTier | 'all'>('all')
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const filtered = useMemo(() => {
    return GIFT_IDEAS.filter((idea) => {
      if (category !== 'all' && idea.category !== category) return false
      if (tier !== 'all' && idea.tier !== tier) return false
      return true
    })
  }, [category, tier])

  const handleAction = async (idea: GiftIdea) => {
    if (onSelectIdea) {
      onSelectIdea({
        title: idea.title[locale],
        priceHint: idea.priceLabel[locale],
        notes: idea.description[locale],
      })
      setCopiedId(idea.id)
      setTimeout(() => setCopiedId((prev) => (prev === idea.id ? null : prev)), 1500)
      return
    }
    try {
      await navigator.clipboard.writeText(`${idea.title[locale]} (${idea.priceLabel[locale]})`)
      setCopiedId(idea.id)
      setTimeout(() => setCopiedId((prev) => (prev === idea.id ? null : prev)), 1800)
    } catch {
      // Ignore clipboard restrictions
    }
  }

  return (
    <div className="space-y-6">
      {!compact && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-crimson">
              {t.giftSection.eyebrow}
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              {t.giftSection.title}
            </h2>
            <p className="mt-2 max-w-xl text-sm text-muted">{t.giftSection.subtitle}</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {BUDGET_TIERS.map((bt) => (
              <button
                key={bt.id}
                type="button"
                onClick={() => setTier(bt.id)}
                className={cn(
                  'rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                  tier === bt.id
                    ? 'border-ink bg-ink text-surface'
                    : 'border-line bg-surface text-muted hover:border-line-strong hover:text-ink'
                )}
              >
                {bt.label[locale]}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Category Filter */}
      <div className="flex flex-wrap items-center gap-2">
        {GIFT_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setCategory(cat.id)}
            className={cn(
              'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
              category === cat.id
                ? 'bg-crimson-soft text-crimson font-semibold'
                : 'bg-recessed/80 text-muted hover:text-ink'
            )}
          >
            {cat.label[locale]}
          </button>
        ))}
      </div>

      {/* Curated Grid */}
      <div
        className={cn(
          'grid gap-4',
          compact ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
        )}
      >
        {(compact ? filtered.slice(0, 6) : filtered.slice(0, 8)).map((idea) => {
          const isDone = copiedId === idea.id
          return (
            <article
              key={idea.id}
              className="group flex flex-col justify-between rounded-xl border border-line bg-surface p-4 transition-colors hover:border-line-strong"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-medium text-brass">
                    {idea.priceLabel[locale]}
                  </span>
                  <span className="text-[11px] uppercase tracking-wider text-muted">
                    {GIFT_CATEGORIES.find((c) => c.id === idea.category)?.label[locale]}
                  </span>
                </div>
                <h3 className="mt-2 font-serif text-base font-semibold leading-snug text-ink">
                  {idea.title[locale]}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-muted">
                  {idea.description[locale]}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-line/70 flex justify-end">
                <button
                  type="button"
                  onClick={() => handleAction(idea)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink transition-colors hover:text-crimson cursor-pointer"
                >
                  {isDone ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-pine" />
                      <span className="text-pine">
                        {onSelectIdea
                          ? locale === 'id'
                            ? 'Ditambahkan'
                            : 'Added'
                          : t.giftSection.copied}
                      </span>
                    </>
                  ) : onSelectIdea ? (
                    <>
                      <Plus className="h-3.5 w-3.5" />
                      <span>{locale === 'id' ? 'Tambah ke wishlist' : 'Add to wishlist'}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>{t.giftSection.copyIdea}</span>
                    </>
                  )}
                </button>
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}
