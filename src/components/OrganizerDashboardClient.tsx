'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  AlertCircle,
  Bookmark,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Database,
  ExternalLink,
  Gift,
  Lock,
  Mail,
  MapPin,
  MessageSquareShare,
  PenLine,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldBan,
  Shuffle,
  Trash2,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react'
import { Navbar } from '@/components/Navbar'
import { FairyGarland, HollyAccent } from '@/components/FestiveDecorations'
import { useLocale } from '@/components/LocaleProvider'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Input, Label, Textarea } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'
import type { OrganizerDashboardPayload } from '@/lib/party-service'
import { saveRecentParty } from '@/lib/recent-parties'
import { SUPPORTED_CURRENCIES } from '@/lib/validation'
import { cn, daysUntilDate, formatBudget, formatEventDate } from '@/lib/utils'

interface Props {
  initialData: OrganizerDashboardPayload
}

export function OrganizerDashboardClient({ initialData }: Props) {
  const router = useRouter()
  const { locale } = useLocale()
  const isId = locale === 'id'

  const [data, setData] = useState<OrganizerDashboardPayload>(initialData)
  const [origin, setOrigin] = useState('')
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  const [bannerError, setBannerError] = useState<string | null>(null)
  const [bannerSuccess, setBannerSuccess] = useState<string | null>(null)

  // Add participant form
  const [newName, setNewName] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [addingPerson, setAddingPerson] = useState(false)

  // Add exclusion form
  const [exGiver, setExGiver] = useState<number>(initialData.participants[0]?.id ?? 0)
  const [exReceiver, setExReceiver] = useState<number>(initialData.participants[1]?.id ?? 0)
  const [exMutual, setExMutual] = useState(true)
  const [addingEx, setAddingEx] = useState(false)

  // Settings form
  const [editName, setEditName] = useState(initialData.party.name)
  const [editDate, setEditDate] = useState(initialData.party.eventDate ?? '')
  const [editBudget, setEditBudget] = useState(
    initialData.party.budgetAmount ? String(Number(initialData.party.budgetAmount)) : ''
  )
  const [editCurrency, setEditCurrency] = useState(initialData.party.budgetCurrency)
  const [editLocation, setEditLocation] = useState(initialData.party.location ?? '')
  const [editNotes, setEditNotes] = useState(initialData.party.notes ?? '')
  const [savingSettings, setSavingSettings] = useState(false)

  // Modals
  const [drawModalOpen, setDrawModalOpen] = useState(false)
  const [redrawModalOpen, setRedrawModalOpen] = useState(false)
  const [resetModalOpen, setResetModalOpen] = useState(false)
  const [drawing, setDrawing] = useState(false)
  const [cloning, setCloning] = useState(false)

  const { party, participants, exclusions, solvability } = data
  const isManualMode = party.drawMode === 'manual'
  const organizerSelf = useMemo(
    () => participants.find((p) => p.isOrganizer) ?? participants[0],
    [participants]
  )

  useEffect(() => {
    setOrigin(window.location.origin)
  }, [])

  useEffect(() => {
    saveRecentParty({
      name: party.name,
      code: party.code,
      organizerToken: party.organizerToken,
      participantToken: organizerSelf?.accessToken,
      status: party.status,
      participantCount: participants.length,
      savedAt: new Date().toISOString(),
    })
  }, [party.name, party.code, party.organizerToken, party.status, participants.length, organizerSelf])

  const participantMap = useMemo(() => {
    const map = new Map<number, OrganizerDashboardPayload['participants'][number]>()
    for (const p of participants) map.set(p.id, p)
    return map
  }, [participants])

  const revealedCount = useMemo(
    () => participants.filter((p) => p.hasRevealed).length,
    [participants]
  )

  const assignedCount = useMemo(
    () => participants.filter((p) => p.hasAssignedMatch).length,
    [participants]
  )

  const formattedBudget = formatBudget(party.budgetAmount, party.budgetCurrency)
  const formattedDate = formatEventDate(party.eventDate, locale)
  const daysLeft = daysUntilDate(party.eventDate)

  const flashSuccess = (msg: string) => {
    setBannerError(null)
    setBannerSuccess(msg)
    setTimeout(() => setBannerSuccess((prev) => (prev === msg ? null : prev)), 3500)
  }

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedKey(key)
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800)
    } catch {
      // Ignore clipboard restrictions
    }
  }

  const buildParticipantUrl = (accessToken: string) =>
    origin ? `${origin}/p/${accessToken}` : `/p/${accessToken}`

  const buildOrganizerUrl = () =>
    origin ? `${origin}/party/${party.organizerToken}` : `/party/${party.organizerToken}`

  const buildShareMessage = (person: OrganizerDashboardPayload['participants'][number]) => {
    const url = buildParticipantUrl(person.accessToken)
    if (isId) {
      return [
        `Halo ${person.name}! Kamu diundang ke acara Secret Santa "${party.name}".`,
        formattedDate ? `Tanggal: ${formattedDate}` : null,
        formattedBudget ? `Budget: ${formattedBudget}` : null,
        party.location ? `Lokasi: ${party.location}` : null,
        ``,
        isManualMode
          ? `Buka link rahasia kamu di sini untuk input nama yang kemarin kamu dapat, masukkan email buat notif, & tulis wishlist kamu:`
          : `Buka link rahasia kamu di sini untuk melihat undian & isi wishlist:`,
        url,
      ]
        .filter((line) => line !== null)
        .join('\n')
    }
    return [
      `Hi ${person.name}! You're invited to "${party.name}" Secret Santa.`,
      formattedDate ? `Date: ${formattedDate}` : null,
      formattedBudget ? `Budget: ${formattedBudget}` : null,
      party.location ? `Location: ${party.location}` : null,
      ``,
      isManualMode
        ? `Open your private link to enter who you drew offline, save your email for wishlist alerts, and add your own wishlist:`
        : `Open your private link to break the seal, see your match, and add your wishlist:`,
      url,
    ]
      .filter((line) => line !== null)
      .join('\n')
  }

  const handleAddParticipant = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newName.trim()) return
    setAddingPerson(true)
    setBannerError(null)
    try {
      const res = await fetch(`/api/parties/${party.organizerToken}/participants`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newName.trim(),
          email: newEmail.trim() || null,
        }),
      })
      const payload = await res.json()
      if (!res.ok) {
        setBannerError(payload.error || 'Failed to add participant')
      } else {
        setData(payload)
        setNewName('')
        setNewEmail('')
        flashSuccess(isId ? 'Peserta ditambahkan.' : 'Participant added.')
      }
    } finally {
      setAddingPerson(false)
    }
  }

  const handleRemoveParticipant = async (participantId: number) => {
    setBannerError(null)
    const res = await fetch(
      `/api/parties/${party.organizerToken}/participants/${participantId}`,
      { method: 'DELETE' }
    )
    const payload = await res.json()
    if (!res.ok) {
      setBannerError(payload.error || 'Failed to remove participant')
    } else {
      setData(payload)
    }
  }

  const handleAddExclusion = async () => {
    if (!exGiver || !exReceiver || exGiver === exReceiver) return
    setAddingEx(true)
    setBannerError(null)
    try {
      const res = await fetch(`/api/parties/${party.organizerToken}/exclusions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          giverId: exGiver,
          excludedReceiverId: exReceiver,
          mutual: exMutual,
        }),
      })
      const payload = await res.json()
      if (!res.ok) {
        setBannerError(payload.error || 'Failed to add exclusion')
      } else {
        setData(payload)
      }
    } finally {
      setAddingEx(false)
    }
  }

  const handleRemoveExclusion = async (exclusionId: number) => {
    setBannerError(null)
    const res = await fetch(
      `/api/parties/${party.organizerToken}/exclusions?id=${exclusionId}`,
      { method: 'DELETE' }
    )
    const payload = await res.json()
    if (!res.ok) {
      setBannerError(payload.error || 'Failed to remove exclusion')
    } else {
      setData(payload)
    }
  }

  const handleDraw = async (options: { redraw?: boolean; action?: 'draw' | 'reset' }) => {
    setDrawing(true)
    setBannerError(null)
    try {
      const res = await fetch(`/api/parties/${party.organizerToken}/draw`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(options),
      })
      const payload = await res.json()
      if (!res.ok) {
        setBannerError(payload.error || 'Could not draw names')
      } else {
        setData(payload)
        setDrawModalOpen(false)
        setRedrawModalOpen(false)
        setResetModalOpen(false)
        flashSuccess(
          options.action === 'reset'
            ? isId
              ? 'Undian direset ke draft. Sekarang kamu bisa ubah peserta & pengecualian.'
              : 'Draw reset to draft. You can edit participants and exclusions again.'
            : isId
              ? 'Nama berhasil diundi! Bagikan link rahasia ke setiap peserta.'
              : 'Names drawn! Share each participant’s private link below.'
        )
      }
    } finally {
      setDrawing(false)
    }
  }

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingSettings(true)
    setBannerError(null)
    try {
      const res = await fetch(`/api/parties/${party.organizerToken}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editName.trim(),
          eventDate: editDate || null,
          budgetAmount: editBudget.trim() || null,
          budgetCurrency: editCurrency,
          location: editLocation.trim() || null,
          notes: editNotes.trim() || null,
        }),
      })
      const payload = await res.json()
      if (!res.ok) {
        setBannerError(payload.error || 'Failed to update settings')
      } else {
        setData(payload)
        flashSuccess(isId ? 'Detail acara disimpan.' : 'Party details saved.')
      }
    } finally {
      setSavingSettings(false)
    }
  }

  const handleCloneGroup = async () => {
    setCloning(true)
    setBannerError(null)
    try {
      const res = await fetch(`/api/parties/${party.organizerToken}/clone`, {
        method: 'POST',
      })
      const payload = await res.json()
      if (!res.ok) {
        setBannerError(payload.error || 'Could not reuse group')
      } else {
        saveRecentParty({
          name: payload.name,
          code: payload.code,
          organizerToken: payload.organizerToken,
          status: 'draft',
          participantCount: payload.participantCount,
          savedAt: new Date().toISOString(),
        })
        router.push(`/party/${payload.organizerToken}`)
      }
    } finally {
      setCloning(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar compact />
      <FairyGarland className="-mb-3 bg-gradient-to-b from-pine-soft/35 to-transparent" />

      <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 py-7 sm:px-6 lg:px-8">
        {/* Top Organizer Header */}
        <div className="stationery-card overflow-hidden rounded-2xl">
          <div className="festive-ribbon h-2 w-full" />
          <div className="p-6 sm:p-7">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-muted">
                    {party.code}
                  </span>
                  <Badge variant={isManualMode ? 'pine' : party.status === 'drawn' ? 'pine' : 'brass'}>
                    {isManualMode ? (
                      <>
                        <PenLine className="h-3 w-3" />
                        {isId ? 'Mode Sudah Diundi Manual' : 'Offline Draw · Manual Match'}
                      </>
                    ) : party.status === 'drawn' ? (
                      isId ? 'Nama Sudah Diundi' : 'Names Drawn'
                    ) : isId ? (
                      'Draft · Siap Diundi'
                    ) : (
                      'Draft · Setup Open'
                    )}
                  </Badge>
                  <Badge variant={data.emailConfigured ? 'pine' : 'neutral'}>
                    <Mail className="h-3 w-3" />
                    {data.emailConfigured
                      ? isId
                        ? 'Email Notif Aktif'
                        : 'Email Alerts On'
                      : isId
                        ? 'Email Mode Preview'
                        : 'Email Preview Mode'}
                  </Badge>
                  <Badge variant="neutral">
                    <Database className="h-3 w-3" />
                    {data.dbMode === 'neon' ? 'Neon Postgres' : 'Local Postgres Preview'}
                  </Badge>
                </div>

                <div className="flex items-center gap-2">
                  <HollyAccent className="-ml-1" />
                  <h1 className="font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                    {party.name}
                  </h1>
                </div>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="h-4 w-4 text-ink/70" />
                    {participants.length} {isId ? 'peserta' : 'participants'}
                  </span>
                  {formattedDate && (
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-ink/70" />
                      {formattedDate}
                      {daysLeft !== null && daysLeft >= 0 && (
                        <span className="font-mono text-xs text-crimson">
                          ({daysLeft === 0 ? (isId ? 'hari ini' : 'today') : `${daysLeft}d`})
                        </span>
                      )}
                    </span>
                  )}
                  {formattedBudget && (
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-ink">
                      <Wallet className="h-4 w-4 text-ink/70" />
                      {formattedBudget}
                    </span>
                  )}
                  {party.location && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 text-ink/70" />
                      {party.location}
                    </span>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2.5">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => copyText('org-link', buildOrganizerUrl())}
                >
                  {copiedKey === 'org-link' ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-pine" />
                      {isId ? 'Link Panitia Tersalin' : 'Organizer Link Copied'}
                    </>
                  ) : (
                    <>
                      <Bookmark className="h-3.5 w-3.5" />
                      {isId ? 'Salin Link Panitia' : 'Copy Organizer Link'}
                    </>
                  )}
                </Button>

                {organizerSelf && (
                  <Link
                    href={`/p/${organizerSelf.accessToken}`}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-pine px-3 text-xs font-medium text-white transition-colors hover:bg-[#173d30]"
                  >
                    <Gift className="h-3.5 w-3.5" />
                    {isId ? 'Halaman Undian Saya' : 'Open My Match Page'}
                  </Link>
                )}

                <Button
                  variant="subtle"
                  size="sm"
                  onClick={handleCloneGroup}
                  disabled={cloning}
                >
                  <RefreshCw className={cn('h-3.5 w-3.5', cloning && 'animate-spin')} />
                  {isId ? 'Pakai Ulang Grup' : 'Reuse Group'}
                </Button>
              </div>
            </div>

            {/* Bookmark reminder */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-canvas px-4 py-2.5 text-xs text-muted">
              <div className="flex items-center gap-2">
                <Lock className="h-3.5 w-3.5 shrink-0 text-pine" />
                <span>
                  {isId
                    ? 'Simpan URL halaman ini sebagai link panitia. Kamu tetap tidak akan melihat siapa mendapat siapa agar kejutan terjaga.'
                    : 'Bookmark this page as your private organizer link. Pairings stay hidden from you so your own Secret Santa stays a surprise.'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Feedback banners */}
        {bannerError && (
          <div
            role="alert"
            className="mt-5 flex items-center gap-2.5 rounded-xl border border-crimson/25 bg-crimson-soft px-4 py-3 text-sm text-crimson"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{bannerError}</span>
          </div>
        )}
        {bannerSuccess && (
          <div
            role="status"
            className="mt-5 flex items-center gap-2.5 rounded-xl border border-pine/20 bg-pine-soft px-4 py-3 text-sm text-pine"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{bannerSuccess}</span>
          </div>
        )}

        {/* Draw Status / CTA Card */}
        <section className="mt-6">
          {isManualMode ? (
            <div className="flex flex-col items-start justify-between gap-5 rounded-2xl border border-pine/20 bg-pine-soft/70 p-5 sm:flex-row sm:items-center sm:p-6">
              <div className="space-y-2 w-full sm:max-w-2xl">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-pine">
                    {isId ? 'Progres Input Hasil Undian Manual' : 'Manual Match Input Progress'}
                  </span>
                  <span className="font-mono text-xs font-semibold text-pine">
                    {assignedCount} / {participants.length}{' '}
                    {isId ? 'sudah input pasangan' : 'matches recorded'}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-surface">
                  <div
                    className="h-full rounded-full bg-pine transition-all duration-300"
                    style={{
                      width: `${
                        participants.length > 0
                          ? Math.round((assignedCount / participants.length) * 100)
                          : 0
                      }%`,
                    }}
                  />
                </div>
                <p className="text-xs text-muted">
                  {isId
                    ? 'Acara ini tidak mengundi ulang. Bagikan link pribadi tiap peserta di bawah — mereka akan memilih sendiri nama yang kemarin didapat & otomatis menerima email setiap targetnya menulis wishlist.'
                    : 'No redraw needed. Share each private link below — participants enter who they drew offline and automatically get emailed when their giftee updates their wishlist.'}
                </p>
              </div>
            </div>
          ) : party.status === 'draft' ? (
            <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-crimson/20 bg-crimson-soft/65 p-5 sm:flex-row sm:items-center sm:p-6">
              <div>
                <h2 className="font-serif text-2xl font-semibold text-ink">
                  {isId ? 'Siap mengundi nama?' : 'Ready to draw names?'}
                </h2>
                <p className="mt-1 text-sm text-muted">
                  {solvability.solvable
                    ? isId
                      ? `${participants.length} peserta dan ${exclusions.length} aturan pengecualian siap diundi secara acak & adil.`
                      : `${participants.length} participants and ${exclusions.length} exclusion rule(s) verified. Everyone gets a unique private link.`
                    : isId
                      ? 'Perbaiki jumlah peserta (min. 3) atau kurangi aturan pengecualian sebelum mengundi.'
                      : 'Check that you have at least 3 participants and solvable exclusion rules before drawing.'}
                </p>
              </div>
              <Button
                size="lg"
                onClick={() => setDrawModalOpen(true)}
                disabled={!solvability.solvable}
                className="shrink-0"
              >
                <Shuffle className="h-4 w-4" />
                {isId ? 'Undi Nama Sekarang' : 'Draw Names Now'}
              </Button>
            </div>
          ) : (
            <div className="flex flex-col items-start justify-between gap-5 rounded-2xl border border-pine/20 bg-pine-soft/70 p-5 sm:flex-row sm:items-center sm:p-6">
              <div className="space-y-2 w-full sm:max-w-lg">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-pine">
                    {isId ? 'Progres Pembukaan Amplop' : 'Envelope Reveal Progress'}
                  </span>
                  <span className="font-mono text-xs font-semibold text-pine">
                    {revealedCount} / {participants.length}{' '}
                    {isId ? 'sudah dibuka' : 'revealed'}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-surface">
                  <div
                    className="h-full rounded-full bg-pine transition-all duration-300"
                    style={{
                      width: `${
                        participants.length > 0
                          ? Math.round((revealedCount / participants.length) * 100)
                          : 0
                      }%`,
                    }}
                  />
                </div>
                <p className="text-xs text-muted">
                  {isId
                    ? 'Kirim link pribadi tiap peserta lewat WhatsApp, Slack, atau email. Mereka bisa membuka segel & mengisi wishlist masing-masing.'
                    : 'Send each participant their private link via WhatsApp, Slack, or email. Only they can open their envelope.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setRedrawModalOpen(true)}
                >
                  <Shuffle className="h-3.5 w-3.5" />
                  {isId ? 'Undi Ulang' : 'Redraw'}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setResetModalOpen(true)}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {isId ? 'Buka Draft' : 'Unlock Draft'}
                </Button>
              </div>
            </div>
          )}
        </section>

        {/* Main 2-Column Content */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Participants & Private Links */}
          <section className="space-y-6 lg:col-span-7">
            <div className="stationery-card rounded-2xl p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-ink">
                    {isId ? 'Peserta & Link Rahasia' : 'Participants & Private Links'}
                  </h2>
                  <p className="mt-0.5 text-xs text-muted">
                    {party.status === 'drawn'
                      ? isId
                        ? 'Bagikan link unik masing-masing peserta — jangan salah kirim ya!'
                        : 'Each link is private to one person. Use Share Invite for a ready-to-send message.'
                      : isId
                        ? 'Peserta sudah bisa membuka linknya sekarang untuk mulai mengisi wishlist sebelum undian.'
                        : 'Participants can already use their links to add wishlist items before you draw.'}
                  </p>
                </div>
              </div>

              <ul className="mt-5 divide-y divide-line">
                {participants.map((person) => {
                  const linkKey = `link-${person.id}`
                  const shareKey = `share-${person.id}`
                  return (
                    <li
                      key={person.id}
                      className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-ink">{person.name}</span>
                          {person.isOrganizer && (
                            <Badge variant="neutral">
                              {isId ? 'Panitia' : 'Organizer'}
                            </Badge>
                          )}
                          {isManualMode ? (
                            <Badge variant={person.hasAssignedMatch ? 'pine' : 'brass'}>
                              {person.hasAssignedMatch
                                ? isId
                                  ? 'Sudah Input'
                                  : 'Match Saved'
                                : isId
                                  ? 'Belum Input'
                                  : 'Pending'}
                            </Badge>
                          ) : (
                            party.status === 'drawn' && (
                              <Badge variant={person.hasRevealed ? 'pine' : 'brass'}>
                                {person.hasRevealed
                                  ? isId
                                    ? 'Sudah Buka'
                                    : 'Opened'
                                  : isId
                                    ? 'Belum Buka'
                                    : 'Unopened'}
                              </Badge>
                            )
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-muted">
                          {person.email ? `${person.email} · ` : ''}
                          {person.wishlistCount}{' '}
                          {isId ? 'item wishlist' : person.wishlistCount === 1 ? 'wishlist item' : 'wishlist items'}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => copyText(linkKey, buildParticipantUrl(person.accessToken))}
                        >
                          {copiedKey === linkKey ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-pine" />
                              {isId ? 'Tersalin' : 'Copied'}
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              {isId ? 'Link' : 'Copy Link'}
                            </>
                          )}
                        </Button>

                        <Button
                          size="sm"
                          variant="subtle"
                          onClick={() => copyText(shareKey, buildShareMessage(person))}
                        >
                          {copiedKey === shareKey ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-pine" />
                              {isId ? 'Pesan Tersalin' : 'Invite Copied'}
                            </>
                          ) : (
                            <>
                              <MessageSquareShare className="h-3.5 w-3.5" />
                              {isId ? 'Teks WA' : 'Invite Text'}
                            </>
                          )}
                        </Button>

                        <Link
                          href={`/p/${person.accessToken}`}
                          title={isId ? 'Buka halaman peserta' : 'Open participant page'}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line text-muted transition-colors hover:bg-recessed hover:text-ink"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>

                        {(party.status === 'draft' || isManualMode) && !person.isOrganizer && (
                          <button
                            type="button"
                            onClick={() => handleRemoveParticipant(person.id)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-crimson-soft hover:text-crimson cursor-pointer"
                            aria-label={`Remove ${person.name}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ul>

              {/* Add Participant Form (Draft or Manual mode) */}
              {(party.status === 'draft' || isManualMode) && (
                <form
                  onSubmit={handleAddParticipant}
                  className="mt-5 rounded-xl border border-line bg-canvas p-4"
                >
                  <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted">
                    <UserPlus className="h-3.5 w-3.5" />
                    {isId ? 'Tambah Peserta Baru' : 'Add Participant'}
                  </p>
                  <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
                    <Input
                      placeholder={isId ? 'Nama peserta' : 'Participant name'}
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                    />
                    <Input
                      type="email"
                      placeholder={isId ? 'Email (opsional)' : 'Email (optional)'}
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                    />
                    <Button
                      type="submit"
                      variant="pine"
                      disabled={addingPerson || !newName.trim()}
                      className="shrink-0"
                    >
                      <Plus className="h-4 w-4" />
                      {isId ? 'Tambah' : 'Add'}
                    </Button>
                  </div>
                </form>
              )}
            </div>
          </section>

          {/* Right: Exclusions & Party Settings */}
          <aside className="space-y-6 lg:col-span-5">
            {/* Exclusions Card (Auto-draw mode only) */}
            {!isManualMode && (
            <div className="stationery-card rounded-2xl p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-serif text-xl font-semibold text-ink">
                  {isId ? 'Aturan Pengecualian' : 'Exclusion Rules'}
                </h2>
                <Badge variant={solvability.solvable ? 'pine' : 'crimson'}>
                  {solvability.solvable
                    ? isId
                      ? 'Valid'
                      : 'Solvable'
                    : isId
                      ? 'Bentrok'
                      : 'Impossible'}
                </Badge>
              </div>
              <p className="mt-1 text-xs text-muted">
                {isId
                  ? 'Tentukan siapa yang tidak boleh menarik nama siapa.'
                  : 'Prevent spouses, partners, or specific pairings from drawing each other.'}
              </p>

              {party.status === 'draft' && participants.length >= 2 && (
                <div className="mt-4 space-y-2.5 rounded-xl border border-line bg-canvas p-3.5">
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <select
                      aria-label="Giver"
                      value={exGiver}
                      onChange={(e) => setExGiver(Number(e.target.value))}
                      className="h-9 rounded-lg border border-line-strong bg-surface px-2.5 text-xs text-ink"
                    >
                      {participants.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Excluded receiver"
                      value={exReceiver}
                      onChange={(e) => setExReceiver(Number(e.target.value))}
                      className="h-9 rounded-lg border border-line-strong bg-surface px-2.5 text-xs text-ink"
                    >
                      {participants.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-center justify-between">
                    <label className="inline-flex items-center gap-2 text-xs text-ink cursor-pointer">
                      <input
                        type="checkbox"
                        checked={exMutual}
                        onChange={(e) => setExMutual(e.target.checked)}
                        className="h-3.5 w-3.5 accent-crimson"
                      />
                      {isId ? 'Dua arah' : 'Both ways'}
                    </label>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleAddExclusion}
                      disabled={addingEx || exGiver === exReceiver}
                    >
                      <ShieldBan className="h-3.5 w-3.5" />
                      {isId ? 'Tambah' : 'Add Rule'}
                    </Button>
                  </div>
                </div>
              )}

              {exclusions.length === 0 ? (
                <p className="mt-4 rounded-xl border border-dashed border-line-strong px-3 py-4 text-center text-xs text-muted">
                  {isId
                    ? 'Belum ada aturan pengecualian.'
                    : 'No exclusions configured.'}
                </p>
              ) : (
                <ul className="mt-4 space-y-1.5">
                  {exclusions.map((ex) => {
                    const giver = participantMap.get(ex.giverId)?.name ?? '?'
                    const receiver = participantMap.get(ex.excludedReceiverId)?.name ?? '?'
                    return (
                      <li
                        key={ex.id}
                        className="flex items-center justify-between rounded-lg border border-line bg-surface px-3 py-2 text-xs"
                      >
                        <span>
                          <strong>{giver}</strong>{' '}
                          <span className="text-muted">
                            {isId ? '≠ dapat' : 'cannot draw'}
                          </span>{' '}
                          <strong>{receiver}</strong>
                        </span>
                        {party.status === 'draft' && (
                          <button
                            type="button"
                            onClick={() => handleRemoveExclusion(ex.id)}
                            className="rounded p-1 text-muted hover:bg-recessed hover:text-crimson cursor-pointer"
                            aria-label="Remove exclusion"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
            )}

            {/* Editable Party Details Card */}
            <form onSubmit={handleSaveSettings} className="stationery-card rounded-2xl p-6 space-y-4">
              <h2 className="font-serif text-xl font-semibold text-ink">
                {isId ? 'Detail Acara' : 'Party Details'}
              </h2>

              <div>
                <Label htmlFor="edit-name">{isId ? 'Nama acara' : 'Exchange name'}</Label>
                <div className="mt-1">
                  <Input
                    id="edit-name"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor="edit-date">{isId ? 'Tanggal' : 'Date'}</Label>
                  <div className="mt-1">
                    <Input
                      id="edit-date"
                      type="date"
                      value={editDate}
                      onChange={(e) => setEditDate(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="edit-budget">{isId ? 'Budget' : 'Budget'}</Label>
                  <div className="mt-1 flex gap-1.5">
                    <select
                      aria-label="Currency"
                      value={editCurrency}
                      onChange={(e) => setEditCurrency(e.target.value)}
                      className="h-10 rounded-lg border border-line-strong bg-surface px-2 font-mono text-xs text-ink"
                    >
                      {SUPPORTED_CURRENCIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <Input
                      id="edit-budget"
                      type="number"
                      min="0"
                      step="any"
                      value={editBudget}
                      onChange={(e) => setEditBudget(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div>
                <Label htmlFor="edit-location">{isId ? 'Lokasi' : 'Location'}</Label>
                <div className="mt-1">
                  <Input
                    id="edit-location"
                    value={editLocation}
                    onChange={(e) => setEditLocation(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="edit-notes">{isId ? 'Catatan / Aturan' : 'Notes / Rules'}</Label>
                <div className="mt-1">
                  <Textarea
                    id="edit-notes"
                    rows={3}
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                  />
                </div>
              </div>

              <Button
                type="submit"
                variant="outline"
                disabled={savingSettings}
                className="w-full"
              >
                <Save className="h-4 w-4" />
                {savingSettings
                  ? isId
                    ? 'Menyimpan...'
                    : 'Saving...'
                  : isId
                    ? 'Simpan Perubahan'
                    : 'Save Details'}
              </Button>
            </form>
          </aside>
        </div>
      </main>

      {/* Draw Confirmation Modal */}
      <Modal
        open={drawModalOpen}
        onClose={() => setDrawModalOpen(false)}
        title={isId ? 'Undi nama sekarang?' : 'Draw Secret Santa names?'}
        description={
          isId
            ? `Sistem akan memasangkan ${participants.length} peserta secara acak dengan mematuhi ${exclusions.length} aturan pengecualian.`
            : `We will randomly pair all ${participants.length} participants while honoring ${exclusions.length} exclusion rule(s).`
        }
      >
        <div className="rounded-xl bg-recessed/70 p-3.5 text-xs leading-relaxed text-muted">
          {isId
            ? 'Setelah diundi, setiap peserta dapat membuka link pribadinya untuk memecahkan segel amplop dan melihat siapa yang mereka dapatkan.'
            : 'Once drawn, each participant can open their private link to break the wax seal and see who they are buying a gift for.'}
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setDrawModalOpen(false)}>
            {isId ? 'Batal' : 'Cancel'}
          </Button>
          <Button
            onClick={() => handleDraw({ action: 'draw' })}
            disabled={drawing}
          >
            <Shuffle className="h-4 w-4" />
            {drawing
              ? isId
                ? 'Mengundi...'
                : 'Drawing...'
              : isId
                ? 'Ya, Undi Sekarang'
                : 'Confirm & Draw'}
          </Button>
        </div>
      </Modal>

      {/* Redraw Confirmation Modal */}
      <Modal
        open={redrawModalOpen}
        onClose={() => setRedrawModalOpen(false)}
        title={isId ? 'Undi ulang semua nama?' : 'Redraw all pairings?'}
        description={
          isId
            ? 'Pasangan lama dan pesan anonim sebelumnya akan dihapus, lalu diundi ulang dari awal.'
            : 'This replaces current matches, resets envelope reveals, and clears previous anonymous messages.'
        }
      >
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setRedrawModalOpen(false)}>
            {isId ? 'Batal' : 'Cancel'}
          </Button>
          <Button
            variant="destructive"
            onClick={() => handleDraw({ action: 'draw', redraw: true })}
            disabled={drawing}
          >
            {drawing
              ? isId
                ? 'Mengundi ulang...'
                : 'Redrawing...'
              : isId
                ? 'Undi Ulang'
                : 'Yes, Redraw All'}
          </Button>
        </div>
      </Modal>

      {/* Reset to Draft Modal */}
      <Modal
        open={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        title={isId ? 'Buka kembali mode draft?' : 'Unlock back to draft?'}
        description={
          isId
            ? 'Undian saat ini akan dihapus agar kamu bisa menambah/menghapus peserta atau mengubah pengecualian.'
            : 'Clears current pairings so you can add or remove participants and edit exclusion rules before drawing again.'
        }
      >
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setResetModalOpen(false)}>
            {isId ? 'Batal' : 'Cancel'}
          </Button>
          <Button
            variant="destructive"
            onClick={() => handleDraw({ action: 'reset' })}
            disabled={drawing}
          >
            {isId ? 'Buka Mode Draft' : 'Unlock Draft'}
          </Button>
        </div>
      </Modal>
    </div>
  )
}
