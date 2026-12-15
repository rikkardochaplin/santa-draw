'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Database,
  ExternalLink,
  Eye,
  EyeOff,
  Gift,
  Heart,
  Lock,
  LogOut,
  Mail,
  MessageCircle,
  PenLine,
  RefreshCw,
  Search,
  ShieldCheck,
  Shuffle,
  Trash2,
  Users,
} from 'lucide-react'
import { Navbar } from '@/components/Navbar'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Input, Label } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'
import type { AdminOverviewPayload, AdminPartyRow } from '@/lib/admin-service'
import { cn, formatBudget } from '@/lib/utils'

interface AdminIdentity {
  email: string
  role: string
}

interface Props {
  initialAdmin: AdminIdentity | null
  initialData: AdminOverviewPayload | null
}

function formatDateTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function AdminDashboardClient({ initialAdmin, initialData }: Props) {
  const [admin, setAdmin] = useState<AdminIdentity | null>(initialAdmin)
  const [data, setData] = useState<AdminOverviewPayload | null>(initialData)

  // Login state
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loggingIn, setLoggingIn] = useState(false)
  const [loginError, setLoginError] = useState<string | null>(null)

  // Dashboard state
  const [activeTab, setActiveTab] = useState<'parties' | 'participants' | 'wishlists'>('parties')
  const [search, setSearch] = useState('')
  const [modeFilter, setModeFilter] = useState<'all' | 'auto' | 'manual'>('all')
  const [refreshing, setRefreshing] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const [selectedParty, setSelectedParty] = useState<AdminPartyRow | null>(null)
  const [partyToDelete, setPartyToDelete] = useState<AdminPartyRow | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const loadOverview = async () => {
    setRefreshing(true)
    setActionError(null)
    try {
      const res = await fetch('/api/admin/overview', { cache: 'no-store' })
      if (res.status === 401) {
        setAdmin(null)
        setData(null)
        return
      }
      const payload = await res.json()
      if (res.ok) {
        const { admin: nextAdmin, ...overview } = payload
        setAdmin(nextAdmin)
        setData(overview)
      } else {
        setActionError(payload.error || 'Gagal memuat data admin.')
      }
    } finally {
      setRefreshing(false)
    }
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoggingIn(true)
    setLoginError(null)
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      })
      const payload = await res.json()
      if (!res.ok) {
        setLoginError(payload.error || 'Email atau password salah.')
        return
      }
      setAdmin(payload.admin)
      setPassword('')
      await loadOverview()
    } catch {
      setLoginError('Terjadi kesalahan jaringan. Coba lagi.')
    } finally {
      setLoggingIn(false)
    }
  }

  const handleLogout = async () => {
    setLoggingOut(true)
    try {
      await fetch('/api/admin/logout', {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
      })
    } catch {
      // Proceed with redirect even if network hiccups
    }
    setAdmin(null)
    setData(null)
    setSelectedParty(null)
    setPartyToDelete(null)
    window.location.assign('/')
  }

  const handleDeleteParty = async () => {
    if (!partyToDelete) return
    setDeleting(true)
    setActionError(null)
    try {
      const res = await fetch(`/api/admin/parties/${partyToDelete.id}`, {
        method: 'DELETE',
      })
      const payload = await res.json()
      if (!res.ok) {
        setActionError(payload.error || 'Gagal menghapus acara.')
      } else {
        const { admin: nextAdmin, ...overview } = payload
        setAdmin(nextAdmin)
        setData(overview)
        if (selectedParty?.id === partyToDelete.id) {
          setSelectedParty(null)
        }
        setPartyToDelete(null)
      }
    } finally {
      setDeleting(false)
    }
  }

  const normalizedQuery = search.trim().toLowerCase()

  const filteredParties = useMemo(() => {
    if (!data) return []
    return data.parties.filter((party) => {
      if (modeFilter !== 'all' && party.drawMode !== modeFilter) return false
      if (!normalizedQuery) return true
      const haystack = [
        party.name,
        party.code,
        party.organizerName,
        party.organizerEmail ?? '',
        party.location ?? '',
        ...party.participants.map((p) => `${p.name} ${p.email ?? ''}`),
      ]
        .join(' ')
        .toLowerCase()
      return haystack.includes(normalizedQuery)
    })
  }, [data, modeFilter, normalizedQuery])

  const allParticipantRows = useMemo(() => {
    if (!data) return []
    const rows: Array<{
      id: number
      name: string
      email: string | null
      isOrganizer: boolean
      hasAssignedMatch: boolean
      hasRevealed: boolean
      wishlistCount: number
      accessToken: string
      createdAt: string
      partyName: string
      partyCode: string
      partyDrawMode: 'auto' | 'manual'
      partyStatus: 'draft' | 'drawn'
    }> = []

    for (const party of data.parties) {
      if (modeFilter !== 'all' && party.drawMode !== modeFilter) continue
      for (const p of party.participants) {
        if (normalizedQuery) {
          const text = `${p.name} ${p.email ?? ''} ${party.name} ${party.code}`.toLowerCase()
          if (!text.includes(normalizedQuery)) continue
        }
        rows.push({
          ...p,
          partyName: party.name,
          partyCode: party.code,
          partyDrawMode: party.drawMode,
          partyStatus: party.status,
        })
      }
    }
    return rows.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  }, [data, modeFilter, normalizedQuery])

  // LOGIN GATE
  if (!admin || !data) {
    return (
      <div className="flex min-h-screen flex-col">
        <Navbar compact />
        <main className="mx-auto flex w-full max-w-md flex-1 items-center px-4 py-12">
          <div className="stationery-card w-full overflow-hidden rounded-2xl">
            <div className="festive-ribbon h-2 w-full" />
            <div className="p-6 sm:p-8">
              <div className="flex flex-col items-center text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-crimson-soft text-crimson">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <p className="mt-3 font-mono text-xs uppercase tracking-[0.18em] text-muted">
                  Superadmin Console
                </p>
                <h1 className="mt-1 font-serif text-3xl font-semibold text-ink">
                  Login Admin
                </h1>
                <p className="mt-1.5 text-sm text-muted">
                  Masuk untuk memantau semua acara, peserta, dan aktivitas Secret Santa.
                </p>
              </div>

              {loginError && (
                <div
                  role="alert"
                  className="mt-5 flex items-center gap-2 rounded-xl border border-crimson/25 bg-crimson-soft px-3.5 py-2.5 text-sm text-crimson"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{loginError}</span>
                </div>
              )}

              <form onSubmit={handleLogin} className="mt-6 space-y-4">
                <div>
                  <Label htmlFor="admin-email">Email Superadmin</Label>
                  <div className="mt-1.5">
                    <Input
                      id="admin-email"
                      type="email"
                      autoComplete="username"
                      placeholder="admin@email.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="admin-password">Password</Label>
                  <div className="relative mt-1.5">
                    <Input
                      id="admin-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="••••••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pr-10"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                      className="absolute inset-y-0 right-0 flex items-center px-3 text-muted hover:text-ink cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <Button type="submit" size="lg" className="w-full" disabled={loggingIn}>
                  <Lock className="h-4 w-4" />
                  {loggingIn ? 'Memverifikasi...' : 'Masuk ke Admin Console'}
                </Button>
              </form>

              <div className="mt-5 border-t border-line pt-4 text-center">
                <Link
                  href="/"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-muted transition-colors hover:text-ink"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Kembali ke Beranda
                </Link>
              </div>
            </div>
          </div>
        </main>
      </div>
    )
  }

  const { summary } = data

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar compact />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-7 sm:px-6 lg:px-8">
        {/* Top Admin Header */}
        <section className="stationery-card overflow-hidden rounded-2xl">
          <div className="festive-ribbon h-2 w-full" />
          <div className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="crimson">
                  <ShieldCheck className="h-3 w-3" />
                  Superadmin
                </Badge>
                <Badge variant="neutral">
                  <Database className="h-3 w-3" />
                  {data.dbMode === 'neon' ? 'Neon Postgres' : 'Local Postgres'}
                </Badge>
                <Badge variant={data.emailConfigured ? 'pine' : 'brass'}>
                  <Mail className="h-3 w-3" />
                  {data.emailConfigured ? 'Gmail SMTP Aktif' : 'Email Mode Preview'}
                </Badge>
              </div>
              <h1 className="mt-2.5 font-serif text-3xl font-semibold tracking-tight text-ink">
                SantaDraw Admin Console
              </h1>
              <p className="mt-0.5 text-sm text-muted">
                Login sebagai <span className="font-mono text-xs text-ink">{admin.email}</span> ·
                Pantau semua acara, peserta, dan aktivitas wishlist secara real-time.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs font-medium text-ink transition-colors hover:bg-recessed"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Beranda
              </Link>
              <Button variant="outline" size="sm" onClick={loadOverview} disabled={refreshing}>
                <RefreshCw className={cn('h-3.5 w-3.5', refreshing && 'animate-spin')} />
                Refresh
              </Button>
              <Button variant="ghost" size="sm" onClick={handleLogout} disabled={loggingOut}>
                <LogOut className="h-3.5 w-3.5" />
                {loggingOut ? 'Keluar...' : 'Logout'}
              </Button>
            </div>
          </div>
        </section>

        {actionError && (
          <div
            role="alert"
            className="mt-5 flex items-center gap-2 rounded-xl border border-crimson/25 bg-crimson-soft px-4 py-3 text-sm text-crimson"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{actionError}</span>
          </div>
        )}

        {/* KPI Cards */}
        <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="stationery-card rounded-2xl p-5">
            <div className="flex items-center justify-between text-xs font-medium text-muted">
              <span>Total Acara (Parties)</span>
              <Gift className="h-4 w-4 text-crimson" />
            </div>
            <p className="mt-2 font-serif text-3xl font-semibold text-ink">{summary.totalParties}</p>
            <p className="mt-1.5 text-xs text-muted">
              {summary.autoParties} auto · {summary.manualParties} manual ·{' '}
              <span className="font-semibold text-pine">+{summary.partiesLast7Days}</span> (7 hari)
            </p>
          </div>

          <div className="stationery-card rounded-2xl p-5">
            <div className="flex items-center justify-between text-xs font-medium text-muted">
              <span>Total Peserta</span>
              <Users className="h-4 w-4 text-pine" />
            </div>
            <p className="mt-2 font-serif text-3xl font-semibold text-ink">
              {summary.totalParticipants}
            </p>
            <p className="mt-1.5 text-xs text-muted">
              {summary.participantsWithEmail} peserta sudah mengisi email notif
            </p>
          </div>

          <div className="stationery-card rounded-2xl p-5">
            <div className="flex items-center justify-between text-xs font-medium text-muted">
              <span>Pasangan Terhubung</span>
              <CheckCircle2 className="h-4 w-4 text-pine" />
            </div>
            <p className="mt-2 font-serif text-3xl font-semibold text-ink">
              {summary.totalAssignments}
            </p>
            <p className="mt-1.5 text-xs text-muted">
              {summary.drawnParties} acara aktif · {summary.draftParties} draft
            </p>
          </div>

          <div className="stationery-card rounded-2xl p-5">
            <div className="flex items-center justify-between text-xs font-medium text-muted">
              <span>Wishlist & Pesan Anonim</span>
              <Heart className="h-4 w-4 text-crimson" />
            </div>
            <p className="mt-2 font-serif text-3xl font-semibold text-ink">
              {summary.totalWishlistItems}
            </p>
            <p className="mt-1.5 flex items-center gap-1 text-xs text-muted">
              <MessageCircle className="h-3.5 w-3.5" />
              {summary.totalMessages} pesan anonim terkirim
            </p>
          </div>
        </section>

        {/* Controls: Tabs + Search + Mode Filter */}
        <section className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="inline-grid grid-cols-3 gap-1 rounded-xl border border-line bg-recessed p-1">
            {(
              [
                { key: 'parties', label: `Acara (${data.parties.length})` },
                { key: 'participants', label: `Peserta (${summary.totalParticipants})` },
                { key: 'wishlists', label: `Wishlist Terbaru (${data.recentWishlists.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  'rounded-lg px-3 py-2 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap',
                  activeTab === tab.key
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-muted hover:text-ink'
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab !== 'wishlists' && (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative sm:w-72">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <Input
                  placeholder="Cari nama acara, kode, peserta, email..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9"
                />
              </div>

              <div className="inline-flex rounded-lg border border-line bg-surface p-0.5 text-xs">
                {(
                  [
                    { key: 'all', label: 'Semua' },
                    { key: 'auto', label: 'Auto' },
                    { key: 'manual', label: 'Manual' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setModeFilter(f.key)}
                    className={cn(
                      'rounded-md px-2.5 py-1.5 font-medium transition-colors cursor-pointer',
                      modeFilter === f.key
                        ? 'bg-ink text-white'
                        : 'text-muted hover:text-ink'
                    )}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* TAB 1: PARTIES TABLE */}
        {activeTab === 'parties' && (
          <section className="stationery-card mt-4 overflow-hidden rounded-2xl">
            {filteredParties.length === 0 ? (
              <div className="px-6 py-12 text-center text-sm text-muted">
                Belum ada acara yang cocok dengan filter ini.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-line bg-recessed/55 text-xs uppercase tracking-wider text-muted">
                    <tr>
                      <th className="px-5 py-3.5 font-semibold">Acara</th>
                      <th className="px-4 py-3.5 font-semibold">Panitia</th>
                      <th className="px-4 py-3.5 font-semibold">Mode & Status</th>
                      <th className="px-4 py-3.5 font-semibold">Peserta & Progres</th>
                      <th className="px-4 py-3.5 font-semibold">Dibuat</th>
                      <th className="px-5 py-3.5 text-right font-semibold">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {filteredParties.map((party) => {
                      const budgetText = formatBudget(party.budgetAmount, party.budgetCurrency)
                      return (
                        <tr key={party.id} className="hover:bg-canvas/70 transition-colors">
                          <td className="px-5 py-4 align-top">
                            <div className="font-semibold text-ink">{party.name}</div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-xs text-muted">
                              <span>{party.code}</span>
                              {budgetText && <span>· {budgetText}</span>}
                              {party.eventDate && (
                                <span className="inline-flex items-center gap-1">
                                  · <Calendar className="h-3 w-3" /> {party.eventDate}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-4 align-top">
                            <div className="font-medium text-ink">{party.organizerName}</div>
                            <div className="text-xs text-muted">
                              {party.organizerEmail || 'Tanpa email'}
                            </div>
                          </td>
                          <td className="px-4 py-4 align-top">
                            <div className="flex flex-wrap gap-1.5">
                              <Badge variant={party.drawMode === 'manual' ? 'pine' : 'neutral'}>
                                {party.drawMode === 'manual' ? (
                                  <>
                                    <PenLine className="h-3 w-3" />
                                    Manual
                                  </>
                                ) : (
                                  <>
                                    <Shuffle className="h-3 w-3" />
                                    Auto
                                  </>
                                )}
                              </Badge>
                              <Badge variant={party.status === 'drawn' ? 'pine' : 'brass'}>
                                {party.status === 'drawn' ? 'Aktif' : 'Draft'}
                              </Badge>
                            </div>
                          </td>
                          <td className="px-4 py-4 align-top text-xs text-muted">
                            <div className="font-medium text-ink">
                              {party.participantCount} peserta · {party.emailCount} email
                            </div>
                            <div className="mt-0.5">
                              {party.drawMode === 'manual'
                                ? `${party.assignedCount}/${party.participantCount} input pasangan`
                                : `${party.revealedCount}/${party.participantCount} buka amplop`}{' '}
                              · {party.wishlistCount} wishlist
                            </div>
                          </td>
                          <td className="px-4 py-4 align-top text-xs text-muted whitespace-nowrap">
                            {formatDateTime(party.createdAt)}
                          </td>
                          <td className="px-5 py-4 align-top text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setSelectedParty(party)}
                              >
                                Detail
                              </Button>
                              <Link
                                href={`/party/${party.organizerToken}`}
                                target="_blank"
                                title="Buka halaman panitia"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line text-muted transition-colors hover:bg-recessed hover:text-ink"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                              </Link>
                              <button
                                type="button"
                                onClick={() => setPartyToDelete(party)}
                                title="Hapus acara"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-crimson-soft hover:text-crimson cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* TAB 2: ALL PARTICIPANTS DIRECTORY */}
        {activeTab === 'participants' && (
          <section className="stationery-card mt-4 overflow-hidden rounded-2xl">
            {allParticipantRows.length === 0 ? (
              <div className="px-6 py-12 text-center text-sm text-muted">
                Belum ada peserta yang cocok dengan pencarian.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-line bg-recessed/55 text-xs uppercase tracking-wider text-muted">
                    <tr>
                      <th className="px-5 py-3.5 font-semibold">Nama Peserta</th>
                      <th className="px-4 py-3.5 font-semibold">Email</th>
                      <th className="px-4 py-3.5 font-semibold">Acara</th>
                      <th className="px-4 py-3.5 font-semibold">Status</th>
                      <th className="px-4 py-3.5 font-semibold">Wishlist</th>
                      <th className="px-5 py-3.5 font-semibold">Terdaftar</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {allParticipantRows.map((p) => (
                      <tr key={p.id} className="hover:bg-canvas/70 transition-colors">
                        <td className="px-5 py-3.5 font-medium text-ink">
                          <div className="flex items-center gap-2">
                            <span>{p.name}</span>
                            {p.isOrganizer && <Badge variant="neutral">Panitia</Badge>}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-muted">
                          {p.email || <span className="italic opacity-60">Belum diisi</span>}
                        </td>
                        <td className="px-4 py-3.5 text-xs">
                          <div className="font-medium text-ink">{p.partyName}</div>
                          <div className="font-mono text-[11px] text-muted">{p.partyCode}</div>
                        </td>
                        <td className="px-4 py-3.5">
                          {p.partyDrawMode === 'manual' ? (
                            <Badge variant={p.hasAssignedMatch ? 'pine' : 'brass'}>
                              {p.hasAssignedMatch ? 'Sudah Input' : 'Belum Input'}
                            </Badge>
                          ) : (
                            <Badge variant={p.hasRevealed ? 'pine' : 'neutral'}>
                              {p.hasRevealed ? 'Sudah Buka' : 'Belum Buka'}
                            </Badge>
                          )}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs text-ink">
                          {p.wishlistCount} item
                        </td>
                        <td className="px-5 py-3.5 text-xs text-muted whitespace-nowrap">
                          {formatDateTime(p.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* TAB 3: RECENT WISHLIST ACTIVITY */}
        {activeTab === 'wishlists' && (
          <section className="stationery-card mt-4 overflow-hidden rounded-2xl p-6">
            <h2 className="font-serif text-xl font-semibold text-ink">
              Aktivitas Wishlist Terbaru
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              20 item wishlist terakhir yang ditambahkan pengguna di seluruh acara.
            </p>

            {data.recentWishlists.length === 0 ? (
              <p className="mt-6 rounded-xl border border-dashed border-line-strong py-10 text-center text-sm text-muted">
                Belum ada item wishlist yang ditambahkan.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-line">
                {data.recentWishlists.map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-ink">{item.title}</span>
                        {item.priceHint && (
                          <span className="font-mono text-xs text-brass">{item.priceHint}</span>
                        )}
                      </div>
                      <p className="text-xs text-muted">
                        oleh <strong className="text-ink">{item.participantName}</strong> di{' '}
                        <span>{item.partyName}</span>{' '}
                        <span className="font-mono text-[11px]">({item.partyCode})</span>
                      </p>
                    </div>
                    <span className="text-xs text-muted whitespace-nowrap">
                      {formatDateTime(item.createdAt)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </main>

      {/* Party Detail Modal */}
      <Modal
        open={Boolean(selectedParty)}
        onClose={() => setSelectedParty(null)}
        title={selectedParty ? `${selectedParty.name} (${selectedParty.code})` : ''}
      >
        {selectedParty && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
              <Badge variant={selectedParty.drawMode === 'manual' ? 'pine' : 'neutral'}>
                {selectedParty.drawMode === 'manual' ? 'Mode Manual' : 'Mode Auto Draw'}
              </Badge>
              <Badge variant={selectedParty.status === 'drawn' ? 'pine' : 'brass'}>
                {selectedParty.status === 'drawn' ? 'Aktif' : 'Draft'}
              </Badge>
              <span>· {selectedParty.participantCount} peserta</span>
              <span>· {selectedParty.wishlistCount} wishlist</span>
            </div>

            <div className="max-h-72 overflow-y-auto rounded-xl border border-line divide-y divide-line">
              {selectedParty.participants.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 font-semibold text-ink">
                      <span>{p.name}</span>
                      {p.isOrganizer && <Badge variant="neutral">Panitia</Badge>}
                    </div>
                    <div className="text-muted truncate">
                      {p.email || 'Belum ada email'} · {p.wishlistCount} wishlist
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge
                      variant={
                        selectedParty.drawMode === 'manual'
                          ? p.hasAssignedMatch
                            ? 'pine'
                            : 'brass'
                          : p.hasRevealed
                            ? 'pine'
                            : 'neutral'
                      }
                    >
                      {selectedParty.drawMode === 'manual'
                        ? p.hasAssignedMatch
                          ? 'Sudah Input'
                          : 'Belum Input'
                        : p.hasRevealed
                          ? 'Sudah Buka'
                          : 'Belum Buka'}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-line pt-3">
              <Link
                href={`/party/${selectedParty.organizerToken}`}
                target="_blank"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-pine hover:underline"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Buka Dashboard Panitia
              </Link>
              <Button size="sm" variant="outline" onClick={() => setSelectedParty(null)}>
                Tutup
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(partyToDelete)}
        onClose={() => !deleting && setPartyToDelete(null)}
        title="Hapus Acara?"
      >
        {partyToDelete && (
          <div className="space-y-4">
            <p className="text-sm text-muted">
              Yakin mau menghapus acara <strong className="text-ink">{partyToDelete.name}</strong>{' '}
              ({partyToDelete.code}) beserta {partyToDelete.participantCount} peserta dan semua
              wishlist-nya? Tindakan ini tidak bisa dibatalkan.
            </p>
            <div className="flex justify-end gap-2">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setPartyToDelete(null)}
                disabled={deleting}
              >
                Batal
              </Button>
              <Button size="sm" onClick={handleDeleteParty} disabled={deleting}>
                <Trash2 className="h-3.5 w-3.5" />
                {deleting ? 'Menghapus...' : 'Ya, Hapus Permanen'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
