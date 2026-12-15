'use client'

import { useState } from 'react'
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  EyeOff,
  Gift,
  Heart,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  PenLine,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Users,
  Wallet,
} from 'lucide-react'
import { Navbar } from '@/components/Navbar'
import { useLocale } from '@/components/LocaleProvider'
import { GiftFinderSection } from '@/components/GiftFinderSection'
import { HollyAccent } from '@/components/FestiveDecorations'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Input, Label, Textarea } from '@/components/ui/Field'
import type { ParticipantPortalPayload } from '@/lib/party-service'
import { cn, daysUntilDate, formatBudget, formatEventDate } from '@/lib/utils'

interface Props {
  initialData: ParticipantPortalPayload
}

export function ParticipantPortalClient({ initialData }: Props) {
  const { locale } = useLocale()
  const isId = locale === 'id'

  const [data, setData] = useState<ParticipantPortalPayload>(initialData)
  const [activeTab, setActiveTab] = useState<'match' | 'wishlist'>('match')
  const [revealing, setRevealing] = useState(false)
  const [hideMatchName, setHideMatchName] = useState(false)

  // Wishlist add form
  const [itemTitle, setItemTitle] = useState('')
  const [itemUrl, setItemUrl] = useState('')
  const [itemPrice, setItemPrice] = useState('')
  const [itemNotes, setItemNotes] = useState('')
  const [addingItem, setAddingItem] = useState(false)
  const [showIdeaPicker, setShowIdeaPicker] = useState(false)

  // Messages
  const [msgToGiftee, setMsgToGiftee] = useState('')
  const [msgToSanta, setMsgToSanta] = useState('')
  const [sendingMsg, setSendingMsg] = useState(false)

  // Email notification settings (self)
  const [emailInput, setEmailInput] = useState(initialData.me.email ?? '')
  const [savingEmail, setSavingEmail] = useState(false)
  const [emailFeedback, setEmailFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  )

  // Manual mode pairing picker
  const [selectedReceiverId, setSelectedReceiverId] = useState<string>(
    initialData.giftee ? String(initialData.giftee.id) : ''
  )
  const [editingManualMatch, setEditingManualMatch] = useState(false)
  const [savingManualMatch, setSavingManualMatch] = useState(false)
  const [manualMatchError, setManualMatchError] = useState<string | null>(null)
  const [manualMatchNotice, setManualMatchNotice] = useState<string | null>(null)

  const { party, me, roster, myWishlist, giftee, fromSantaMessages } = data
  const isManualMode = party.drawMode === 'manual'
  const otherParticipants = roster.filter((member) => member.id !== me.id)

  const formattedBudget = formatBudget(party.budgetAmount, party.budgetCurrency)
  const formattedDate = formatEventDate(party.eventDate, locale)
  const daysLeft = daysUntilDate(party.eventDate)

  const handleReveal = async () => {
    setRevealing(true)
    try {
      const res = await fetch(`/api/participant/${me.accessToken}/reveal`, {
        method: 'POST',
      })
      if (res.ok) {
        const updated = await res.json()
        setData(updated)
      }
    } finally {
      setRevealing(false)
    }
  }

  const handleAddWishlistItem = async (
    payload: { title: string; url?: string; priceHint?: string; notes?: string }
  ) => {
    const cleanTitle = payload.title.trim()
    if (!cleanTitle) return

    // Optimistic update: show item immediately & clear form (0ms perceived latency)
    const tempId = -Date.now()
    const previousData = data
    const optimisticItem = {
      id: tempId,
      title: cleanTitle,
      url: payload.url?.trim() || null,
      priceHint: payload.priceHint?.trim() || null,
      notes: payload.notes?.trim() || null,
      createdAt: new Date().toISOString(),
    }

    setData((prev) => ({
      ...prev,
      myWishlist: [...prev.myWishlist, optimisticItem],
    }))
    setItemTitle('')
    setItemUrl('')
    setItemPrice('')
    setItemNotes('')
    setAddingItem(true)

    try {
      const res = await fetch(`/api/participant/${me.accessToken}/wishlist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: cleanTitle,
          url: optimisticItem.url,
          priceHint: optimisticItem.priceHint,
          notes: optimisticItem.notes,
        }),
      })
      if (res.ok) {
        const updated = await res.json()
        setData(updated)
      } else {
        setData(previousData)
      }
    } catch {
      setData(previousData)
    } finally {
      setAddingItem(false)
    }
  }

  const handleDeleteWishlistItem = async (itemId: number) => {
    // Optimistic delete: remove item from UI immediately
    const previousData = data
    setData((prev) => ({
      ...prev,
      myWishlist: prev.myWishlist.filter((item) => item.id !== itemId),
    }))

    try {
      const res = await fetch(`/api/participant/${me.accessToken}/wishlist/${itemId}`, {
        method: 'DELETE',
      })
      if (res.ok) {
        const updated = await res.json()
        setData(updated)
      } else {
        setData(previousData)
      }
    } catch {
      setData(previousData)
    }
  }

  const handleToggleClaim = async (itemId: number) => {
    // Optimistic checkbox toggle: flip immediately
    const previousData = data
    setData((prev) => ({
      ...prev,
      giftee: prev.giftee
        ? {
            ...prev.giftee,
            wishlist: prev.giftee.wishlist.map((item) =>
              item.id === itemId
                ? { ...item, isClaimedBySanta: !item.isClaimedBySanta }
                : item
            ),
          }
        : null,
    }))

    try {
      const res = await fetch(`/api/participant/${me.accessToken}/claim/${itemId}`, {
        method: 'POST',
      })
      if (res.ok) {
        const updated = await res.json()
        setData(updated)
      } else {
        setData(previousData)
      }
    } catch {
      setData(previousData)
    }
  }

  const handleSendMessage = async (channel: 'to_giftee' | 'to_santa', body: string) => {
    const cleanBody = body.trim()
    if (!cleanBody) return

    // Optimistic chat bubble: append message & clear input immediately (0ms delay!)
    const tempId = -Date.now()
    const optimisticMsg = {
      id: tempId,
      senderRole: (channel === 'to_giftee' ? 'santa' : 'giftee') as 'santa' | 'giftee',
      body: cleanBody,
      createdAt: new Date().toISOString(),
    }

    if (channel === 'to_giftee') setMsgToGiftee('')
    else setMsgToSanta('')

    setData((prev) => {
      if (channel === 'to_giftee' && prev.giftee) {
        return {
          ...prev,
          giftee: {
            ...prev.giftee,
            messages: [...prev.giftee.messages, optimisticMsg],
          },
        }
      }
      if (channel === 'to_santa') {
        return {
          ...prev,
          fromSantaMessages: [...prev.fromSantaMessages, optimisticMsg],
        }
      }
      return prev
    })

    setSendingMsg(true)
    try {
      const res = await fetch(`/api/participant/${me.accessToken}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channel, body: cleanBody }),
      })
      if (res.ok) {
        const payload = await res.json()
        if (payload.message) {
          setData((prev) => {
            if (channel === 'to_giftee' && prev.giftee) {
              return {
                ...prev,
                giftee: {
                  ...prev.giftee,
                  messages: prev.giftee.messages.map((m) =>
                    m.id === tempId ? payload.message : m
                  ),
                },
              }
            }
            if (channel === 'to_santa') {
              return {
                ...prev,
                fromSantaMessages: prev.fromSantaMessages.map((m) =>
                  m.id === tempId ? payload.message : m
                ),
              }
            }
            return prev
          })
        }
      } else {
        // Rollback optimistic message on error
        setData((prev) => {
          if (channel === 'to_giftee' && prev.giftee) {
            return {
              ...prev,
              giftee: {
                ...prev.giftee,
                messages: prev.giftee.messages.filter((m) => m.id !== tempId),
              },
            }
          }
          if (channel === 'to_santa') {
            return {
              ...prev,
              fromSantaMessages: prev.fromSantaMessages.filter((m) => m.id !== tempId),
            }
          }
          return prev
        })
      }
    } catch {
      // Rollback on network failure
      setData((prev) => {
        if (channel === 'to_giftee' && prev.giftee) {
          return {
            ...prev,
            giftee: {
              ...prev.giftee,
              messages: prev.giftee.messages.filter((m) => m.id !== tempId),
            },
          }
        }
        if (channel === 'to_santa') {
          return {
            ...prev,
            fromSantaMessages: prev.fromSantaMessages.filter((m) => m.id !== tempId),
          }
        }
        return prev
      })
    } finally {
      setSendingMsg(false)
    }
  }

  const handleSaveEmail = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingEmail(true)
    setEmailFeedback(null)
    try {
      const res = await fetch(`/api/participant/${me.accessToken}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailInput.trim() || null }),
      })
      const payload = await res.json()
      if (!res.ok) {
        setEmailFeedback({
          type: 'err',
          text: payload.error || (isId ? 'Gagal menyimpan email.' : 'Failed to save email.'),
        })
      } else {
        const { emailNotification, ...portalData } = payload
        setData(portalData)
        setEmailInput(portalData.me.email ?? '')
        setEmailFeedback({
          type: 'ok',
          text: emailNotification?.sent
            ? isId
              ? 'Email tersimpan! Wishlist targetmu juga langsung dikirim ke inbox kamu.'
              : 'Email saved! Your giftee’s existing wishlist was just sent to your inbox.'
            : isId
              ? 'Email tersimpan! Kamu akan dapat email otomatis tiap targetmu isi wishlist.'
              : 'Email saved! You’ll get emailed automatically when your giftee adds wishlist items.',
        })
      }
    } finally {
      setSavingEmail(false)
    }
  }

  const handleSaveManualMatch = async (e: React.FormEvent) => {
    e.preventDefault()
    const parsedId = Number(selectedReceiverId)
    if (!Number.isInteger(parsedId) || parsedId <= 0) {
      setManualMatchError(
        isId ? 'Pilih dulu nama yang kemarin kamu dapat ya.' : 'Please select who you drew first.'
      )
      return
    }

    setSavingManualMatch(true)
    setManualMatchError(null)
    setManualMatchNotice(null)
    try {
      const res = await fetch(`/api/participant/${me.accessToken}/assignment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          receiverId: parsedId,
          email: emailInput.trim() || null,
        }),
      })
      const payload = await res.json()
      if (!res.ok) {
        setManualMatchError(
          payload.error ||
            (isId ? 'Gagal menyimpan pilihan nama.' : 'Could not save your Secret Santa match.')
        )
      } else {
        const { emailNotification, ...portalData } = payload
        setData(portalData)
        setEmailInput(portalData.me.email ?? '')
        setEditingManualMatch(false)
        if (emailNotification?.sent) {
          setManualMatchNotice(
            isId
              ? 'Berhasil disimpan! Wishlist dia sudah langsung dikirim ke email kamu.'
              : 'Match saved! Their existing wishlist has been emailed to you.'
          )
        } else {
          setManualMatchNotice(
            isId
              ? 'Berhasil disimpan! Begitu dia menulis/mengupdate wishlist, kamu akan otomatis dapat email.'
              : 'Match saved! As soon as they add or update their wishlist, you’ll get an email.'
          )
        }
      }
    } finally {
      setSavingManualMatch(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar compact />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {/* Personal Welcome Header */}
        <section className="stationery-card overflow-hidden rounded-2xl">
          <div className="festive-ribbon h-2 w-full" />
          <div className="p-6 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Badge variant="crimson">
                  <Lock className="h-3 w-3" />
                  {isId ? 'Halaman Rahasia Peserta' : 'Private Participant Portal'}
                </Badge>
                <span className="font-mono text-xs text-muted">{party.code}</span>
              </div>
              <span className="text-xs text-muted">
                {isId ? `Panitia: ${party.organizerName}` : `Hosted by ${party.organizerName}`}
              </span>
            </div>

            <h1 className="mt-3 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              {isId ? `Halo, ${me.name}` : `Hello, ${me.name}`}
            </h1>
            <p className="mt-1 text-base text-muted">{party.name}</p>

            {/* Event meta strip */}
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line pt-4 text-sm text-muted">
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
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-ink">
                  <Wallet className="h-4 w-4 text-ink/70" />
                  {isId ? `Batas: ${formattedBudget}` : `Limit: ${formattedBudget}`}
                </span>
              )}
              {party.location && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-ink/70" />
                  {party.location}
                </span>
              )}
            </div>

            {party.notes && (
              <div className="mt-4 rounded-xl bg-recessed/70 px-4 py-3 text-sm text-ink">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted block mb-1">
                  {isId ? 'Catatan Panitia' : 'Organizer Notes'}
                </span>
                <p className="whitespace-pre-line leading-relaxed">{party.notes}</p>
              </div>
            )}

            {/* Email Notification Strip */}
            <form
              onSubmit={handleSaveEmail}
              className="mt-4 rounded-xl border border-line bg-canvas p-3.5"
            >
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-pine-soft text-pine">
                    <Mail className="h-3.5 w-3.5" />
                  </span>
                  <div className="text-xs">
                    <p className="font-semibold text-ink">
                      {isId ? 'Email Notifikasi Wishlist' : 'Wishlist Email Alerts'}
                    </p>
                    <p className="text-muted">
                      {isId
                        ? 'Otomatis dapat email begitu target Secret Santa kamu nulis/update wishlist.'
                        : 'Get emailed automatically whenever your giftee adds or updates their wishlist.'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 sm:w-80 shrink-0">
                  <Input
                    type="email"
                    aria-label={isId ? 'Email kamu' : 'Your email'}
                    placeholder={isId ? 'nama@email.com' : 'you@example.com'}
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                  />
                  <Button
                    type="submit"
                    size="sm"
                    variant="pine"
                    disabled={savingEmail}
                    className="shrink-0"
                  >
                    {savingEmail
                      ? isId
                        ? 'Menyimpan...'
                        : 'Saving...'
                      : isId
                        ? 'Simpan'
                        : 'Save'}
                  </Button>
                </div>
              </div>
              {emailFeedback && (
                <p
                  className={cn(
                    'mt-2 flex items-center gap-1.5 text-xs font-medium',
                    emailFeedback.type === 'ok' ? 'text-pine' : 'text-crimson'
                  )}
                >
                  {emailFeedback.type === 'ok' ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  )}
                  <span>{emailFeedback.text}</span>
                </p>
              )}
            </form>
          </div>
        </section>

        {/* Primary View Switcher */}
        <div
          className="mt-6 grid grid-cols-2 gap-1.5 rounded-xl border border-line bg-recessed p-1"
          role="tablist"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'match'}
            onClick={() => setActiveTab('match')}
            className={cn(
              'flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-all cursor-pointer',
              activeTab === 'match'
                ? 'bg-surface text-ink shadow-xs'
                : 'text-muted hover:text-ink'
            )}
          >
            <Gift className="h-4 w-4 text-crimson" />
            <span>
              {isManualMode
                ? isId
                  ? 'Target Kado Saya'
                  : 'Who I Got'
                : isId
                  ? 'Undian Saya'
                  : 'My Secret Match'}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'wishlist'}
            onClick={() => setActiveTab('wishlist')}
            className={cn(
              'flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-all cursor-pointer',
              activeTab === 'wishlist'
                ? 'bg-surface text-ink shadow-xs'
                : 'text-muted hover:text-ink'
            )}
          >
            <Heart className="h-4 w-4 text-pine" />
            <span>
              {isId ? 'Wishlist Saya & Pesan' : 'My Wishlist & Inbox'}
            </span>
            {fromSantaMessages.length > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-crimson px-1.5 font-mono text-[11px] font-semibold text-white">
                {fromSantaMessages.length}
              </span>
            )}
          </button>
        </div>

        {/* TAB 1: MY MATCH */}
        {activeTab === 'match' && (
          <div className="mt-6 space-y-6">
            {party.status === 'draft' ? (
              <div className="stationery-card rounded-2xl p-8 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brass-soft text-brass">
                  <Clock className="h-5 w-5" />
                </div>
                <h2 className="mt-4 font-serif text-2xl font-semibold text-ink">
                  {isId ? 'Menunggu Panitia Mengundi Nama' : 'Waiting for the Draw'}
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
                  {isId
                    ? `${party.organizerName} belum memulai undian. Sambil menunggu, kamu bisa mulai mengisi wishlist supaya Secret Santa-mu nanti punya inspirasi kado!`
                    : `${party.organizerName} hasn’t drawn names yet. While you wait, add a few ideas to your wishlist so your future Secret Santa knows what you love.`}
                </p>
                <div className="mt-5">
                  <Button variant="pine" onClick={() => setActiveTab('wishlist')}>
                    <Heart className="h-4 w-4" />
                    {isId ? 'Isi Wishlist Saya Sekarang' : 'Build My Wishlist Now'}
                  </Button>
                </div>
              </div>
            ) : isManualMode && (!giftee || editingManualMatch) ? (
              /* MANUAL MODE: PICK WHO YOU DREW OFFLINE */
              <div className="stationery-card overflow-hidden rounded-2xl border-line-strong bg-[#fdfbf7] p-6 sm:p-10">
                <div className="mx-auto max-w-lg">
                  <div className="text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-pine-soft text-pine">
                      <PenLine className="h-5 w-5" />
                    </div>
                    <p className="mt-4 font-mono text-xs uppercase tracking-[0.18em] text-pine">
                      {isId ? 'Mode Sudah Diundi Manual' : 'Offline Draw · Manual Input'}
                    </p>
                    <h2 className="mt-2 font-serif text-3xl font-semibold text-ink">
                      {isId
                        ? 'Siapa nama yang kemarin kamu dapat?'
                        : 'Who did you draw offline?'}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-muted">
                      {isId
                        ? 'Pilih nama orang yang kemarin kamu dapetin saat undian. Identitasmu tetap rahasia — dan begitu dia nulis wishlist di web ini, kamu langsung dapat email otomatis!'
                        : 'Select the person you drew. Your identity stays secret — and whenever they add or update their wishlist, you’ll automatically receive an email!'}
                    </p>
                  </div>

                  {manualMatchError && (
                    <div
                      role="alert"
                      className="mt-5 flex items-start gap-2 rounded-xl border border-crimson/25 bg-crimson-soft px-3.5 py-2.5 text-sm text-crimson"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{manualMatchError}</span>
                    </div>
                  )}

                  <form onSubmit={handleSaveManualMatch} className="mt-6 space-y-4">
                    <div>
                      <Label htmlFor="manual-giftee-select">
                        {isId
                          ? 'Nama yang kemarin aku dapat (target kado)'
                          : 'Person I am Secret Santa for'}
                      </Label>
                      <div className="mt-1.5">
                        <select
                          id="manual-giftee-select"
                          value={selectedReceiverId}
                          onChange={(e) => setSelectedReceiverId(e.target.value)}
                          className="h-11 w-full rounded-xl border border-line-strong bg-surface px-3.5 text-sm font-medium text-ink focus-visible:outline-none focus-visible:border-ink"
                        >
                          <option value="">
                            {isId ? '— Pilih nama peserta —' : '— Select a participant —'}
                          </option>
                          {otherParticipants.map((person) => (
                            <option key={person.id} value={person.id}>
                              {person.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="manual-santa-email">
                        {isId
                          ? 'Email kamu (untuk terima notif wishlist otomatis)'
                          : 'Your email (for automatic wishlist alerts)'}
                      </Label>
                      <div className="mt-1.5">
                        <Input
                          id="manual-santa-email"
                          type="email"
                          placeholder={isId ? 'nama@email.com' : 'you@example.com'}
                          value={emailInput}
                          onChange={(e) => setEmailInput(e.target.value)}
                        />
                      </div>
                      <p className="mt-1 text-xs text-muted">
                        {isId
                          ? 'Begitu target kamu menulis wishlist, detailnya langsung masuk ke email ini.'
                          : 'As soon as they write their wishlist, it will be emailed straight to this address.'}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                      {editingManualMatch && giftee && (
                        <Button
                          type="button"
                          variant="ghost"
                          onClick={() => {
                            setEditingManualMatch(false)
                            setManualMatchError(null)
                            setSelectedReceiverId(String(giftee.id))
                          }}
                        >
                          {isId ? 'Batal' : 'Cancel'}
                        </Button>
                      )}
                      <Button
                        type="submit"
                        size="lg"
                        variant="pine"
                        disabled={savingManualMatch || !selectedReceiverId}
                      >
                        <Check className="h-4 w-4" />
                        {savingManualMatch
                          ? isId
                            ? 'Menyimpan...'
                            : 'Saving...'
                          : isId
                            ? 'Simpan & Lihat Wishlist-nya'
                            : 'Save & View Their Wishlist'}
                      </Button>
                    </div>
                  </form>
                </div>
              </div>
            ) : !giftee ? (
              /* WAX-SEAL ENVELOPE REVEAL */
              <div className="stationery-card relative overflow-hidden rounded-2xl border-line-strong bg-[#fdfbf7] px-6 py-12 text-center sm:px-12 sm:py-16">
                {/* Envelope V-flap visual */}
                <div
                  className="envelope-flap pointer-events-none absolute inset-x-0 top-0 h-32 bg-[#f3ede2] border-b border-line"
                  aria-hidden="true"
                />

                <div className="relative z-10 mx-auto max-w-md">
                  <HollyAccent className="mx-auto mb-2 h-7 w-12" />
                  <button
                    type="button"
                    onClick={handleReveal}
                    disabled={revealing}
                    aria-label={isId ? 'Pecahkan segel dan lihat undian' : 'Break seal and reveal match'}
                    className="wax-seal-shadow group mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-crimson text-white transition-transform duration-200 hover:scale-105 active:scale-95 disabled:opacity-60 cursor-pointer"
                  >
                    <div className="flex flex-col items-center">
                      <Gift className="h-7 w-7 transition-transform duration-200 group-hover:-rotate-6" />
                      <span className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.2em] text-white/85">
                        NOEL
                      </span>
                    </div>
                  </button>

                  <p className="mt-7 font-mono text-xs uppercase tracking-[0.18em] text-brass">
                    {isId ? `Khusus untuk ${me.name}` : `For ${me.name}'s Eyes Only`}
                  </p>
                  <h2 className="mt-2 font-serif text-3xl font-semibold text-ink sm:text-4xl">
                    {isId ? 'Amplop Secret Santa-mu sudah siap.' : 'Your Secret Santa envelope is sealed.'}
                  </h2>
                  <p className="mt-2.5 text-sm leading-relaxed text-muted">
                    {isId
                      ? 'Pastikan tidak ada yang mengintip layar kamu. Klik tombol di bawah untuk memecahkan segel lilin dan melihat siapa yang kamu dapatkan.'
                      : 'Make sure nobody is peeking over your shoulder, then break the wax seal to see who you’re gifting to.'}
                  </p>

                  <div className="mt-7">
                    <Button size="lg" onClick={handleReveal} disabled={revealing}>
                      <Sparkles className="h-4 w-4" />
                      {revealing
                        ? isId
                          ? 'Membuka segel...'
                          : 'Opening envelope...'
                        : isId
                          ? 'Pecahkan Segel & Lihat Nama'
                          : 'Break Seal & Reveal Match'}
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              /* REVEALED GIFTEE WORKSPACE */
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="space-y-6 lg:col-span-7">
                  {/* Match Reveal Card */}
                  <div className="stationery-card overflow-hidden rounded-2xl">
                    <div className="flex items-center justify-between border-b border-line bg-recessed/55 px-6 py-3">
                      <span className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-crimson">
                        {isId ? 'Target Kado Rahasia Kamu' : 'Your Secret Santa Match'}
                      </span>
                      <div className="flex items-center gap-3">
                        {isManualMode && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedReceiverId(String(giftee.id))
                              setManualMatchError(null)
                              setEditingManualMatch(true)
                            }}
                            className="inline-flex items-center gap-1 text-xs font-medium text-pine hover:underline cursor-pointer"
                          >
                            <PenLine className="h-3 w-3" />
                            {isId ? 'Ganti nama' : 'Change'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setHideMatchName((v) => !v)}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink cursor-pointer"
                        >
                          {hideMatchName ? (
                            <>
                              <Eye className="h-3.5 w-3.5" />
                              {isId ? 'Tampilkan' : 'Show name'}
                            </>
                          ) : (
                            <>
                              <EyeOff className="h-3.5 w-3.5" />
                              {isId ? 'Sembunyikan' : 'Hide name'}
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {manualMatchNotice && (
                      <div className="flex items-center gap-2 border-b border-pine/20 bg-pine-soft/75 px-6 py-2.5 text-xs font-medium text-pine">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span>{manualMatchNotice}</span>
                      </div>
                    )}

                    <div className="p-6 sm:p-8 text-center">
                      <p className="text-sm text-muted">
                        {isId ? 'Kamu menjadi Secret Santa untuk' : 'You are buying a gift for'}
                      </p>
                      <div className="mt-3">
                        {hideMatchName ? (
                          <span className="inline-block rounded-xl bg-recessed px-6 py-3 font-mono text-lg tracking-widest text-muted">
                            ••••••••
                          </span>
                        ) : (
                          <p className="font-serif text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
                            {giftee.name}
                          </p>
                        )}
                      </div>
                      {formattedBudget && (
                        <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-brass-soft px-3.5 py-1 font-mono text-xs font-medium text-brass">
                          {isId ? `Budget maksimal: ${formattedBudget}` : `Suggested budget: ${formattedBudget}`}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Giftee's Wishlist */}
                  <div className="stationery-card rounded-2xl p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="font-serif text-2xl font-semibold text-ink">
                          {isId ? `Wishlist ${giftee.name}` : `${giftee.name}’s Wishlist`}
                        </h3>
                        <p className="mt-0.5 text-xs text-muted">
                          {isId
                            ? 'Centang item untuk catatan pribadi kamu — mereka tidak akan tahu item mana yang kamu pilih.'
                            : 'Check off an item for your own tracking — they will never see what you checked off.'}
                        </p>
                      </div>
                      <Badge variant="pine">
                        {giftee.wishlist.length} {isId ? 'item' : 'items'}
                      </Badge>
                    </div>

                    {giftee.wishlist.length === 0 ? (
                      <div className="mt-4 rounded-xl border border-dashed border-line-strong bg-canvas px-5 py-7 text-center text-sm text-muted">
                        {isId
                          ? `${giftee.name} belum mengisi wishlist. Kamu bisa kirim pertanyaan anonim di samping untuk minta petunjuk!`
                          : `${giftee.name} hasn’t added wishlist items yet. Send them an anonymous hint request using the Q&A box!`}
                      </div>
                    ) : (
                      <ul className="mt-4 space-y-2.5">
                        {giftee.wishlist.map((item) => (
                          <li
                            key={item.id}
                            className={cn(
                              'flex items-start gap-3 rounded-xl border p-3.5 transition-colors',
                              item.isClaimedBySanta
                                ? 'border-pine/30 bg-pine-soft/45'
                                : 'border-line bg-surface'
                            )}
                          >
                            <button
                              type="button"
                              onClick={() => handleToggleClaim(item.id)}
                              aria-label={
                                item.isClaimedBySanta ? 'Unmark as planned' : 'Mark as planned'
                              }
                              className={cn(
                                'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors cursor-pointer',
                                item.isClaimedBySanta
                                  ? 'border-pine bg-pine text-white'
                                  : 'border-line-strong bg-surface hover:border-pine'
                              )}
                            >
                              {item.isClaimedBySanta && <Check className="h-3.5 w-3.5" />}
                            </button>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={cn(
                                    'text-sm font-semibold',
                                    item.isClaimedBySanta
                                      ? 'text-pine line-through'
                                      : 'text-ink'
                                  )}
                                >
                                  {item.title}
                                </span>
                                {item.priceHint && (
                                  <span className="font-mono text-xs text-brass">
                                    {item.priceHint}
                                  </span>
                                )}
                                {item.isClaimedBySanta && (
                                  <Badge variant="pine">
                                    {isId ? 'Dipilih' : 'Planned'}
                                  </Badge>
                                )}
                              </div>
                              {item.notes && (
                                <p className="mt-1 text-xs text-muted">{item.notes}</p>
                              )}
                              {item.url && (
                                <a
                                  href={item.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-crimson hover:underline"
                                >
                                  {isId ? 'Lihat referensi produk' : 'Open product link'}
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                {/* Anonymous Q&A to Giftee */}
                <div className="lg:col-span-5">
                  <div className="stationery-card flex h-full flex-col rounded-2xl p-6">
                    <div className="flex items-center gap-2">
                      <MessageCircle className="h-4 w-4 text-crimson" />
                      <h3 className="font-serif text-xl font-semibold text-ink">
                        {isId ? `Tanya ${giftee.name} secara Anonim` : `Ask ${giftee.name} Anonymously`}
                      </h3>
                    </div>
                    <p className="mt-1 text-xs text-muted">
                      {isId
                        ? 'Pesanmu akan tampil sebagai "Dari Secret Santa-mu". Identitasmu 100% aman.'
                        : 'Messages appear to them as "Your Secret Santa". Your identity stays hidden.'}
                    </p>

                    <div className="mt-4 flex-1 space-y-2.5 overflow-y-auto rounded-xl border border-line bg-canvas p-3.5 min-h-[210px] max-h-[340px]">
                      {giftee.messages.length === 0 ? (
                        <p className="py-10 text-center text-xs text-muted">
                          {isId
                            ? 'Belum ada pesan. Coba tanya ukuran baju, warna favorit, atau alergi makanan!'
                            : 'No messages yet. Ask about clothing sizes, favorite coffee, or hobbies!'}
                        </p>
                      ) : (
                        giftee.messages.map((m) => (
                          <div
                            key={m.id}
                            className={cn(
                              'flex flex-col',
                              m.senderRole === 'santa' ? 'items-end' : 'items-start'
                            )}
                          >
                            <span className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted">
                              {m.senderRole === 'santa'
                                ? isId
                                  ? 'Kamu (Secret Santa)'
                                  : 'You (Secret Santa)'
                                : giftee.name}
                            </span>
                            <div
                              className={cn(
                                'max-w-[85%] rounded-xl px-3.5 py-2 text-sm',
                                m.senderRole === 'santa'
                                  ? 'bg-crimson text-white'
                                  : 'border border-line bg-surface text-ink'
                              )}
                            >
                              {m.body}
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault()
                        handleSendMessage('to_giftee', msgToGiftee)
                      }}
                      className="mt-3 flex gap-2"
                    >
                      <Input
                        placeholder={
                          isId
                            ? 'Tulis pertanyaan anonim...'
                            : 'Write an anonymous question...'
                        }
                        value={msgToGiftee}
                        onChange={(e) => setMsgToGiftee(e.target.value)}
                      />
                      <Button
                        type="submit"
                        disabled={sendingMsg || !msgToGiftee.trim()}
                        className="shrink-0"
                        aria-label={isId ? 'Kirim pesan anonim' : 'Send anonymous message'}
                      >
                        <Send className="h-4 w-4" />
                      </Button>
                    </form>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: MY WISHLIST & INBOX FROM MY SANTA */}
        {activeTab === 'wishlist' && (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <div className="stationery-card rounded-2xl p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-serif text-2xl font-semibold text-ink">
                      {isId ? 'Wishlist Pribadi Saya' : 'My Personal Wishlist'}
                    </h2>
                    <p className="mt-0.5 text-xs text-muted">
                      {isId
                        ? 'Begitu kamu menambah wishlist di sini, Secret Santa kamu otomatis dapat email (identitasnya tetap rahasia!).'
                        : 'Whenever you add items here, your Secret Santa automatically receives an email alert (their identity stays secret!).'}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="subtle"
                    onClick={() => setShowIdeaPicker((v) => !v)}
                  >
                    <Sparkles className="h-3.5 w-3.5 text-brass" />
                    {showIdeaPicker
                      ? isId
                        ? 'Tutup Inspirasi'
                        : 'Hide Ideas'
                      : isId
                        ? 'Cari Inspirasi'
                        : 'Browse Ideas'}
                  </Button>
                </div>

                {showIdeaPicker && (
                  <div className="mt-4 rounded-xl border border-line bg-canvas p-4">
                    <GiftFinderSection
                      compact
                      onSelectIdea={(idea) => handleAddWishlistItem(idea)}
                    />
                  </div>
                )}

                {/* Add Wishlist Item Form */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    handleAddWishlistItem({
                      title: itemTitle,
                      url: itemUrl,
                      priceHint: itemPrice,
                      notes: itemNotes,
                    })
                  }}
                  className="mt-5 space-y-3 rounded-xl border border-line bg-canvas p-4"
                >
                  <div>
                    <Label htmlFor="wish-title">
                      {isId ? 'Barang yang diinginkan' : 'What would you love?'}
                    </Label>
                    <div className="mt-1">
                      <Input
                        id="wish-title"
                        placeholder={
                          isId
                            ? 'cth. Tumbler Corkcicle warna sage, atau buku Atomic Habits'
                            : 'e.g. Ceramic pour-over coffee dripper, or wool desk mat'
                        }
                        value={itemTitle}
                        onChange={(e) => setItemTitle(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="wish-url">
                        {isId ? 'Link toko (opsional)' : 'Store link (optional)'}
                      </Label>
                      <div className="mt-1">
                        <Input
                          id="wish-url"
                          placeholder="https://..."
                          value={itemUrl}
                          onChange={(e) => setItemUrl(e.target.value)}
                        />
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="wish-price">
                        {isId ? 'Perkiraan harga (opsional)' : 'Price hint (optional)'}
                      </Label>
                      <div className="mt-1">
                        <Input
                          id="wish-price"
                          placeholder={isId ? 'cth. Rp 200rb' : 'e.g. ~$25'}
                          value={itemPrice}
                          onChange={(e) => setItemPrice(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="wish-notes">
                      {isId ? 'Catatan warna / ukuran (opsional)' : 'Size, color, or notes (optional)'}
                    </Label>
                    <div className="mt-1">
                      <Textarea
                        id="wish-notes"
                        rows={2}
                        placeholder={
                          isId
                            ? 'cth. Ukuran L, warna netral/olive'
                            : 'e.g. Size M, prefer matte black or sage green'
                        }
                        value={itemNotes}
                        onChange={(e) => setItemNotes(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      variant="pine"
                      disabled={addingItem || !itemTitle.trim()}
                    >
                      <Plus className="h-4 w-4" />
                      {addingItem
                        ? isId
                          ? 'Menyimpan...'
                          : 'Adding...'
                        : isId
                          ? 'Tambah ke Wishlist'
                          : 'Add to Wishlist'}
                    </Button>
                  </div>
                </form>

                {/* My Wishlist Items */}
                {myWishlist.length === 0 ? (
                  <p className="mt-5 rounded-xl border border-dashed border-line-strong px-4 py-6 text-center text-sm text-muted">
                    {isId
                      ? 'Wishlist kamu masih kosong. Tambahkan 2–3 ide supaya Secret Santa-mu makin gampang memilih!'
                      : 'Your wishlist is empty. Add 2–3 ideas so your Secret Santa has great options!'}
                  </p>
                ) : (
                  <ul className="mt-5 space-y-2.5">
                    {myWishlist.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-start justify-between gap-3 rounded-xl border border-line bg-surface p-3.5"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-ink">
                              {item.title}
                            </span>
                            {item.priceHint && (
                              <span className="font-mono text-xs text-brass">
                                {item.priceHint}
                              </span>
                            )}
                          </div>
                          {item.notes && (
                            <p className="mt-1 text-xs text-muted">{item.notes}</p>
                          )}
                          {item.url && (
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-pine hover:underline"
                            >
                              {item.url.replace(/^https?:\/\//, '').slice(0, 42)}
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteWishlistItem(item.id)}
                          className="rounded-lg p-1.5 text-muted transition-colors hover:bg-crimson-soft hover:text-crimson cursor-pointer"
                          aria-label={isId ? `Hapus ${item.title}` : `Delete ${item.title}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* Right Sidebar: Messages from My Santa + Roster */}
            <aside className="space-y-6 lg:col-span-5">
              <div className="stationery-card rounded-2xl p-6">
                <div className="flex items-center gap-2">
                  <MessageCircle className="h-4 w-4 text-pine" />
                  <h3 className="font-serif text-xl font-semibold text-ink">
                    {isId ? 'Pesan dari Secret Santa-mu' : 'Messages from Your Santa'}
                  </h3>
                </div>
                <p className="mt-1 text-xs text-muted">
                  {isId
                    ? 'Jika Secret Santa-mu bertanya sesuatu secara anonim, kamu bisa langsung membalas di sini.'
                    : 'If your Secret Santa sends an anonymous question, reply to them here.'}
                </p>

                <div className="mt-4 space-y-2.5 overflow-y-auto rounded-xl border border-line bg-canvas p-3.5 min-h-[160px] max-h-[280px]">
                  {fromSantaMessages.length === 0 ? (
                    <p className="py-8 text-center text-xs text-muted">
                      {isId
                        ? 'Belum ada pesan dari Secret Santa-mu.'
                        : 'No messages from your Secret Santa yet.'}
                    </p>
                  ) : (
                    fromSantaMessages.map((m) => (
                      <div
                        key={m.id}
                        className={cn(
                          'flex flex-col',
                          m.senderRole === 'giftee' ? 'items-end' : 'items-start'
                        )}
                      >
                        <span className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted">
                          {m.senderRole === 'santa'
                            ? isId
                              ? 'Secret Santa-mu'
                              : 'Your Secret Santa'
                            : isId
                              ? 'Kamu'
                              : 'You'}
                        </span>
                        <div
                          className={cn(
                            'max-w-[85%] rounded-xl px-3.5 py-2 text-sm',
                            m.senderRole === 'giftee'
                              ? 'bg-pine text-white'
                              : 'border border-line bg-surface text-ink'
                          )}
                        >
                          {m.body}
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {party.status === 'drawn' && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      handleSendMessage('to_santa', msgToSanta)
                    }}
                    className="mt-3 flex gap-2"
                  >
                    <Input
                      placeholder={
                        isId
                          ? 'Kirim petunjuk ke Secret Santa-mu...'
                          : 'Send a hint to your Secret Santa...'
                      }
                      value={msgToSanta}
                      onChange={(e) => setMsgToSanta(e.target.value)}
                    />
                    <Button
                      type="submit"
                      variant="pine"
                      disabled={sendingMsg || !msgToSanta.trim()}
                      className="shrink-0"
                      aria-label={isId ? 'Balas ke Secret Santa' : 'Reply to Secret Santa'}
                    >
                      <Send className="h-4 w-4" />
                    </Button>
                  </form>
                )}
              </div>

              {/* Group Roster */}
              <div className="stationery-card rounded-2xl p-6">
                <div className="flex items-center justify-between">
                  <h3 className="flex items-center gap-2 font-serif text-lg font-semibold text-ink">
                    <Users className="h-4 w-4 text-muted" />
                    {isId ? 'Daftar Peserta' : 'Group Roster'}
                  </h3>
                  <span className="font-mono text-xs text-muted">{roster.length}</span>
                </div>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {roster.map((member) => (
                    <li
                      key={member.id}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium',
                        member.id === me.id
                          ? 'border-pine/30 bg-pine-soft text-pine'
                          : 'border-line bg-canvas text-ink'
                      )}
                    >
                      {member.id === me.id && <CheckCircle2 className="h-3 w-3" />}
                      <span>{member.name}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </aside>
          </div>
        )}
      </main>
    </div>
  )
}
