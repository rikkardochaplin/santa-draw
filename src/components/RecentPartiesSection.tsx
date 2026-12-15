'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowUpRight, Link2, Trash2 } from 'lucide-react'
import { useLocale } from '@/components/LocaleProvider'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Field'
import { Badge } from '@/components/ui/Badge'
import {
  getRecentParties,
  removeRecentParty,
  type RecentPartyRecord,
} from '@/lib/recent-parties'

export function RecentPartiesSection() {
  const router = useRouter()
  const { locale, t } = useLocale()
  const [recent, setRecent] = useState<RecentPartyRecord[]>([])
  const [linkInput, setLinkInput] = useState('')
  const [linkError, setLinkError] = useState<string | null>(null)

  useEffect(() => {
    setRecent(getRecentParties())
  }, [])

  const handleOpenLink = (e: React.FormEvent) => {
    e.preventDefault()
    setLinkError(null)
    const raw = linkInput.trim()
    if (!raw) return

    // Extract /party/<token> or /p/<token> from either full URL or relative path
    const match = raw.match(/\/(party|p)\/([A-Za-z0-9_-]+)/)
    if (match) {
      router.push(`/${match[1]}/${match[2]}`)
      return
    }

    setLinkError(
      locale === 'id'
        ? 'Masukkan link lengkap /party/... atau /p/... yang valid.'
        : 'Please paste a valid /party/... or /p/... link.'
    )
  }

  const handleRemove = (token: string) => {
    removeRecentParty(token)
    setRecent(getRecentParties())
  }

  return (
    <div id="find-party" className="grid grid-cols-1 gap-6 lg:grid-cols-12 scroll-mt-24">
      <div className="stationery-card rounded-2xl p-6 lg:col-span-5">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-pine">
          <Link2 className="h-3.5 w-3.5" />
          <span>{t.nav.findParty}</span>
        </div>
        <h3 className="mt-2 font-serif text-2xl font-semibold text-ink">
          {t.recent.findTitle}
        </h3>
        <p className="mt-1.5 text-sm text-muted">{t.recent.findSubtitle}</p>
        <form onSubmit={handleOpenLink} className="mt-4 flex flex-col gap-2.5 sm:flex-row">
          <Input
            placeholder={t.recent.findPlaceholder}
            value={linkInput}
            onChange={(e) => setLinkInput(e.target.value)}
            error={linkError ?? undefined}
          />
          <Button type="submit" variant="pine" className="shrink-0">
            {t.recent.findBtn}
          </Button>
        </form>
      </div>

      <div className="stationery-card rounded-2xl p-6 lg:col-span-7">
        <h3 className="font-serif text-2xl font-semibold text-ink">{t.recent.title}</h3>
        <p className="mt-1 text-sm text-muted">{t.recent.subtitle}</p>

        {recent.length === 0 ? (
          <div className="mt-5 rounded-xl border border-dashed border-line-strong bg-canvas/70 px-5 py-7 text-center text-sm text-muted">
            {locale === 'id'
              ? 'Belum ada acara yang dibuat dari browser ini. Buat acara baru di atas — link panitia akan otomatis tersimpan di sini.'
              : 'No parties saved on this browser yet. Create one above and your organizer dashboard will stay bookmarked here.'}
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-line">
            {recent.map((item) => (
              <li
                key={item.organizerToken}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-1 last:pb-0"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-semibold text-ink">{item.name}</span>
                    <Badge variant={item.status === 'drawn' ? 'pine' : 'brass'}>
                      {item.status === 'drawn'
                        ? locale === 'id'
                          ? 'Sudah Diundi'
                          : 'Drawn'
                        : locale === 'id'
                          ? 'Draft'
                          : 'Draft'}
                    </Badge>
                  </div>
                  <p className="mt-0.5 font-mono text-xs text-muted">
                    {item.code} · {item.participantCount}{' '}
                    {locale === 'id' ? 'peserta' : 'participants'}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    href={`/party/${item.organizerToken}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-line-strong bg-surface px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:bg-recessed"
                  >
                    {t.recent.openDashboard}
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleRemove(item.organizerToken)}
                    className="rounded-lg p-1.5 text-muted hover:bg-recessed hover:text-crimson cursor-pointer"
                    aria-label="Forget saved party"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
