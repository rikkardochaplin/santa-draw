'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardPaste,
  PenLine,
  Plus,
  ShieldBan,
  Shuffle,
  Trash2,
  Users,
} from 'lucide-react'
import { useLocale } from '@/components/LocaleProvider'
import { HollyAccent } from '@/components/FestiveDecorations'
import { Button } from '@/components/ui/Button'
import { Input, Label, Textarea } from '@/components/ui/Field'
import { Badge } from '@/components/ui/Badge'
import { SUPPORTED_CURRENCIES } from '@/lib/validation'
import { checkClientSolvability } from '@/lib/solvability-client'
import { saveRecentParty } from '@/lib/recent-parties'
import { cn } from '@/lib/utils'

interface DraftPerson {
  key: string
  name: string
  email: string
}

interface DraftExclusion {
  id: string
  giverIndex: number
  excludedReceiverIndex: number
  mutual: boolean
}

let keyCounter = 3

export function PartyBuilderForm() {
  const router = useRouter()
  const { locale, t } = useLocale()
  const b = t.builder

  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [drawMode, setDrawMode] = useState<'auto' | 'manual'>('auto')

  // Step 1: Organizer + Participants
  const [organizerName, setOrganizerName] = useState('')
  const [organizerEmail, setOrganizerEmail] = useState('')
  const [others, setOthers] = useState<DraftPerson[]>([
    { key: 'p-1', name: '', email: '' },
    { key: 'p-2', name: '', email: '' },
  ])
  const [showBulkPaste, setShowBulkPaste] = useState(false)
  const [bulkText, setBulkText] = useState('')

  // Step 2: Party Details
  const [partyName, setPartyName] = useState('')
  const [eventDate, setEventDate] = useState('')
  const [budgetAmount, setBudgetAmount] = useState('')
  const [budgetCurrency, setBudgetCurrency] = useState<(typeof SUPPORTED_CURRENCIES)[number]>('IDR')
  const [location, setLocation] = useState('')
  const [notes, setNotes] = useState('')

  // Step 3: Exclusions
  const [exclusions, setExclusions] = useState<DraftExclusion[]>([])
  const [selectedGiver, setSelectedGiver] = useState<number>(0)
  const [selectedReceiver, setSelectedReceiver] = useState<number>(1)
  const [isMutual, setIsMutual] = useState<boolean>(true)

  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const validOthers = useMemo(
    () => others.filter((p) => p.name.trim().length > 0),
    [others]
  )

  const allNamedPeople = useMemo(() => {
    const list: { index: number; name: string; isOrganizer: boolean }[] = []
    if (organizerName.trim()) {
      list.push({ index: 0, name: organizerName.trim(), isOrganizer: true })
    } else {
      list.push({
        index: 0,
        name: locale === 'id' ? 'Kamu (Panitia)' : 'You (Organizer)',
        isOrganizer: true,
      })
    }
    validOthers.forEach((p, idx) => {
      list.push({ index: idx + 1, name: p.name.trim(), isOrganizer: false })
    })
    return list
  }, [organizerName, validOthers, locale])

  const totalValidCount = (organizerName.trim() ? 1 : 0) + validOthers.length

  const expandedExclusions = useMemo(() => {
    const pairs: { giverIndex: number; excludedReceiverIndex: number }[] = []
    for (const ex of exclusions) {
      if (
        ex.giverIndex < allNamedPeople.length &&
        ex.excludedReceiverIndex < allNamedPeople.length &&
        ex.giverIndex !== ex.excludedReceiverIndex
      ) {
        pairs.push({
          giverIndex: ex.giverIndex,
          excludedReceiverIndex: ex.excludedReceiverIndex,
        })
        if (ex.mutual) {
          pairs.push({
            giverIndex: ex.excludedReceiverIndex,
            excludedReceiverIndex: ex.giverIndex,
          })
        }
      }
    }
    return pairs
  }, [exclusions, allNamedPeople.length])

  const isSolvable = useMemo(() => {
    if (allNamedPeople.length < 3) return false
    return checkClientSolvability(allNamedPeople.length, expandedExclusions)
  }, [allNamedPeople.length, expandedExclusions])

  const addPersonRow = () => {
    keyCounter += 1
    setOthers((prev) => [...prev, { key: `p-${keyCounter}`, name: '', email: '' }])
  }

  const removePersonRow = (key: string) => {
    setOthers((prev) => (prev.length > 2 ? prev.filter((p) => p.key !== key) : prev))
  }

  const updatePersonRow = (key: string, field: 'name' | 'email', value: string) => {
    setOthers((prev) => prev.map((p) => (p.key === key ? { ...p, [field]: value } : p)))
  }

  const handleApplyBulk = () => {
    const lines = bulkText
      .split(/\r?\n|,/)
      .map((line) => line.trim())
      .filter(Boolean)
    if (lines.length === 0) {
      setShowBulkPaste(false)
      return
    }
    const existingFilled = others.filter((p) => p.name.trim().length > 0)
    const added: DraftPerson[] = lines.map((line) => {
      keyCounter += 1
      return { key: `p-${keyCounter}`, name: line.slice(0, 80), email: '' }
    })
    setOthers([...existingFilled, ...added])
    setBulkText('')
    setShowBulkPaste(false)
  }

  const handleAddExclusion = () => {
    if (selectedGiver === selectedReceiver) return
    const exists = exclusions.some(
      (ex) =>
        (ex.giverIndex === selectedGiver && ex.excludedReceiverIndex === selectedReceiver) ||
        (ex.mutual &&
          ex.giverIndex === selectedReceiver &&
          ex.excludedReceiverIndex === selectedGiver)
    )
    if (exists) return

    setExclusions((prev) => [
      ...prev,
      {
        id: `${selectedGiver}-${selectedReceiver}-${Date.now()}`,
        giverIndex: selectedGiver,
        excludedReceiverIndex: selectedReceiver,
        mutual: isMutual,
      },
    ])
  }

  const removeExclusion = (id: string) => {
    setExclusions((prev) => prev.filter((ex) => ex.id !== id))
  }

  const validateStep1 = (): boolean => {
    setErrorMsg(null)
    if (!organizerName.trim()) {
      setErrorMsg(
        locale === 'id'
          ? 'Masukkan nama kamu sebagai panitia dulu ya.'
          : 'Please enter your name as the organizer.'
      )
      return false
    }
    if (validOthers.length < 2) {
      setErrorMsg(b.minPeopleHint)
      return false
    }
    return true
  }

  const validateStep2 = (): boolean => {
    setErrorMsg(null)
    if (!partyName.trim() || partyName.trim().length < 2) {
      setErrorMsg(
        locale === 'id'
          ? 'Beri nama acara tukar kado kamu (minimal 2 karakter).'
          : 'Please give your gift exchange a name (at least 2 characters).'
      )
      return false
    }
    return true
  }

  const goToStep = (next: 1 | 2 | 3) => {
    if (next > 1 && !validateStep1()) return
    if (next > 2 && !validateStep2()) return
    setErrorMsg(null)
    setStep(next)
  }

  const handleCreate = async () => {
    if (!validateStep1() || !validateStep2()) return
    if (drawMode === 'auto' && !isSolvable) {
      setErrorMsg(b.solvableFail)
      return
    }

    setSubmitting(true)
    setErrorMsg(null)
    try {
      const res = await fetch('/api/parties', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: partyName.trim(),
          organizerName: organizerName.trim(),
          organizerEmail: organizerEmail.trim() || null,
          eventDate: eventDate || null,
          budgetAmount: budgetAmount.trim() || null,
          budgetCurrency,
          location: location.trim() || null,
          notes: notes.trim() || null,
          drawMode,
          participants: validOthers.map((p) => ({
            name: p.name.trim(),
            email: p.email.trim() || null,
          })),
          exclusions:
            drawMode === 'manual'
              ? []
              : exclusions
                  .filter(
                    (ex) =>
                      ex.giverIndex < allNamedPeople.length &&
                      ex.excludedReceiverIndex < allNamedPeople.length &&
                      ex.giverIndex !== ex.excludedReceiverIndex
                  )
                  .map((ex) => ({
                    giverIndex: ex.giverIndex,
                    excludedReceiverIndex: ex.excludedReceiverIndex,
                    mutual: ex.mutual,
                  })),
        }),
      })

      const data = await res.json()
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not create party')
        setSubmitting(false)
        return
      }

      saveRecentParty({
        name: data.name,
        code: data.code,
        organizerToken: data.organizerToken,
        participantToken: data.organizerParticipantToken ?? undefined,
        status: data.status === 'drawn' ? 'drawn' : 'draft',
        participantCount: data.participantCount,
        savedAt: new Date().toISOString(),
      })

      router.push(`/party/${data.organizerToken}`)
    } catch {
      setErrorMsg(
        locale === 'id'
          ? 'Terjadi kesalahan jaringan. Coba lagi ya.'
          : 'Network error while creating your party. Please try again.'
      )
      setSubmitting(false)
    }
  }

  return (
    <div
      id="create-exchange"
      className="stationery-card overflow-hidden rounded-2xl scroll-mt-24"
    >
      {/* Subtle Nordic Christmas ribbon top bar */}
      <div className="festive-ribbon h-2 w-full" />

      <div className="p-6 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <HollyAccent className="-ml-1" />
              <h2 className="font-serif text-2xl font-semibold tracking-tight text-ink">
                {b.cardTitle}
              </h2>
            </div>
            <p className="mt-1 text-sm text-muted">{b.cardSubtitle}</p>
          </div>
          <Badge variant={totalValidCount >= 3 ? 'pine' : 'neutral'}>
            <Users className="h-3.5 w-3.5" />
            {totalValidCount} {locale === 'id' ? 'peserta' : 'people'}
          </Badge>
        </div>

        {/* Draw Mode Switcher */}
        <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setDrawMode('auto')}
            className={cn(
              'flex items-start gap-3 rounded-xl border p-3 text-left transition-all cursor-pointer',
              drawMode === 'auto'
                ? 'border-crimson bg-crimson-soft/60 shadow-xs'
                : 'border-line bg-surface hover:border-line-strong'
            )}
          >
            <span
              className={cn(
                'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                drawMode === 'auto' ? 'bg-crimson text-white' : 'bg-recessed text-muted'
              )}
            >
              <Shuffle className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-ink">
                {locale === 'id' ? 'Undi Otomatis di Web' : 'Auto Draw Online'}
              </p>
              <p className="mt-0.5 text-[11px] leading-snug text-muted">
                {locale === 'id'
                  ? 'Sistem mengundi nama secara acak dengan aturan pengecualian.'
                  : 'Randomly draw Secret Santa names with exclusion rules.'}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setDrawMode('manual')
              if (step === 3) setStep(2)
            }}
            className={cn(
              'flex items-start gap-3 rounded-xl border p-3 text-left transition-all cursor-pointer',
              drawMode === 'manual'
                ? 'border-pine bg-pine-soft/75 shadow-xs'
                : 'border-line bg-surface hover:border-line-strong'
            )}
          >
            <span
              className={cn(
                'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                drawMode === 'manual' ? 'bg-pine text-white' : 'bg-recessed text-muted'
              )}
            >
              <PenLine className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-ink">
                {locale === 'id' ? 'Sudah Diundi Manual' : 'Already Drawn Offline'}
              </p>
              <p className="mt-0.5 text-[11px] leading-snug text-muted">
                {locale === 'id'
                  ? 'Tanpa undi ulang — peserta input nama yang didapat & terima email wishlist.'
                  : 'No redraw — participants pick who they drew & get wishlist emails.'}
              </p>
            </div>
          </button>
        </div>

        {/* Step Navigation Pills */}
        <div
          className={cn(
            'mt-4 grid gap-1.5 rounded-xl bg-recessed p-1',
            drawMode === 'manual' ? 'grid-cols-2' : 'grid-cols-3'
          )}
          role="tablist"
          aria-label="Setup steps"
        >
          {(drawMode === 'manual'
            ? ([
                { num: 1, label: b.tab1 },
                { num: 2, label: b.tab2 },
              ] as const)
            : ([
                { num: 1, label: b.tab1 },
                { num: 2, label: b.tab2 },
                { num: 3, label: b.tab3 },
              ] as const)
          ).map((item) => (
            <button
              key={item.num}
              type="button"
              role="tab"
              aria-selected={step === item.num}
              onClick={() => goToStep(item.num)}
              className={cn(
                'rounded-lg px-2.5 py-2 text-xs font-semibold transition-all cursor-pointer truncate',
                step === item.num
                  ? 'bg-surface text-ink shadow-xs'
                  : 'text-muted hover:text-ink'
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-crimson/25 bg-crimson-soft px-3.5 py-2.5 text-sm text-crimson"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* STEP 1: PARTICIPANTS */}
        {step === 1 && (
          <div className="mt-5 space-y-5">
            <div>
              <Label htmlFor="organizer-name">{b.organizerLabel}</Label>
              <div className="mt-1.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <Input
                  id="organizer-name"
                  placeholder={b.organizerPlaceholder}
                  value={organizerName}
                  onChange={(e) => setOrganizerName(e.target.value)}
                  autoComplete="name"
                />
                <Input
                  id="organizer-email"
                  type="email"
                  placeholder={b.organizerEmailPlaceholder}
                  value={organizerEmail}
                  onChange={(e) => setOrganizerEmail(e.target.value)}
                  autoComplete="email"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <Label>{b.participantsLabel}</Label>
                <button
                  type="button"
                  onClick={() => setShowBulkPaste((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-pine hover:underline cursor-pointer"
                >
                  <ClipboardPaste className="h-3.5 w-3.5" />
                  {b.bulkAdd}
                </button>
              </div>

              {showBulkPaste && (
                <div className="mt-2 rounded-xl border border-line bg-recessed/65 p-3">
                  <Textarea
                    rows={3}
                    placeholder={b.bulkPlaceholder}
                    value={bulkText}
                    onChange={(e) => setBulkText(e.target.value)}
                  />
                  <div className="mt-2 flex justify-end gap-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setShowBulkPaste(false)}
                    >
                      {locale === 'id' ? 'Batal' : 'Cancel'}
                    </Button>
                    <Button size="sm" variant="pine" onClick={handleApplyBulk}>
                      {b.bulkApply}
                    </Button>
                  </div>
                </div>
              )}

              <div className="mt-2 max-h-60 space-y-2 overflow-y-auto pr-1">
                {others.map((person, idx) => (
                  <div key={person.key} className="flex items-center gap-2">
                    <span className="w-5 shrink-0 text-right font-mono text-xs text-muted">
                      {idx + 2}.
                    </span>
                    <Input
                      aria-label={`${b.participantPlaceholder} ${idx + 2}`}
                      placeholder={`${b.participantPlaceholder} ${idx + 2}`}
                      value={person.name}
                      onChange={(e) => updatePersonRow(person.key, 'name', e.target.value)}
                    />
                    <Input
                      aria-label={`Email ${idx + 2}`}
                      type="email"
                      placeholder={b.organizerEmailPlaceholder}
                      value={person.email}
                      onChange={(e) => updatePersonRow(person.key, 'email', e.target.value)}
                      className="hidden sm:block"
                    />
                    <button
                      type="button"
                      onClick={() => removePersonRow(person.key)}
                      disabled={others.length <= 2}
                      className="inline-flex h-10 w-9 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-recessed hover:text-crimson disabled:opacity-30 cursor-pointer"
                      aria-label="Remove participant"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <Button variant="outline" size="sm" onClick={addPersonRow}>
                  <Plus className="h-3.5 w-3.5" />
                  {b.addParticipant}
                </Button>
                <span className="text-xs text-muted">{b.minPeopleHint}</span>
              </div>
            </div>

            <div className="flex justify-end border-t border-line pt-4">
              <Button size="lg" onClick={() => goToStep(2)}>
                {b.nextStep}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {/* STEP 2: PARTY DETAILS */}
        {step === 2 && (
          <div className="mt-5 space-y-4">
            <div>
              <Label htmlFor="party-name">{b.partyNameLabel}</Label>
              <div className="mt-1.5">
                <Input
                  id="party-name"
                  placeholder={b.partyNamePlaceholder}
                  value={partyName}
                  onChange={(e) => setPartyName(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <Label htmlFor="event-date">{b.dateLabel}</Label>
                <div className="mt-1.5">
                  <Input
                    id="event-date"
                    type="date"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="budget-amount">{b.budgetLabel}</Label>
                <div className="mt-1.5 flex gap-2">
                  <select
                    aria-label="Currency"
                    value={budgetCurrency}
                    onChange={(e) =>
                      setBudgetCurrency(e.target.value as (typeof SUPPORTED_CURRENCIES)[number])
                    }
                    className="h-10 rounded-lg border border-line-strong bg-surface px-2.5 font-mono text-xs font-medium text-ink focus-visible:outline-none focus-visible:border-ink"
                  >
                    {SUPPORTED_CURRENCIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <Input
                    id="budget-amount"
                    type="number"
                    min="0"
                    step="any"
                    placeholder={b.budgetPlaceholder}
                    value={budgetAmount}
                    onChange={(e) => setBudgetAmount(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div>
              <Label htmlFor="party-location">{b.locationLabel}</Label>
              <div className="mt-1.5">
                <Input
                  id="party-location"
                  placeholder={b.locationPlaceholder}
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="party-notes">{b.notesLabel}</Label>
              <div className="mt-1.5">
                <Textarea
                  id="party-notes"
                  rows={3}
                  placeholder={b.notesPlaceholder}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-line pt-4">
              <Button variant="ghost" onClick={() => setStep(1)}>
                <ArrowLeft className="h-4 w-4" />
                {b.backStep}
              </Button>
              {drawMode === 'manual' ? (
                <Button size="lg" variant="pine" onClick={handleCreate} disabled={submitting}>
                  {submitting
                    ? b.creating
                    : locale === 'id'
                      ? 'Buat Acara & Link Peserta'
                      : 'Create Party & Links'}
                </Button>
              ) : (
                <Button size="lg" onClick={() => goToStep(3)}>
                  {b.nextStep}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        )}

        {/* STEP 3: EXCLUSIONS */}
        {step === 3 && (
          <div className="mt-5 space-y-4">
            <p className="text-sm text-muted">{b.exclusionsIntro}</p>

            <div className="rounded-xl border border-line bg-recessed/55 p-3.5 space-y-3">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
                <select
                  aria-label="Person A"
                  value={selectedGiver}
                  onChange={(e) => setSelectedGiver(Number(e.target.value))}
                  className="h-10 w-full rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink focus-visible:outline-none focus-visible:border-ink"
                >
                  {allNamedPeople.map((p) => (
                    <option key={p.index} value={p.index}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <span className="text-center text-xs font-medium text-muted">
                  {b.cannotDraw}
                </span>
                <select
                  aria-label="Person B"
                  value={selectedReceiver}
                  onChange={(e) => setSelectedReceiver(Number(e.target.value))}
                  className="h-10 w-full rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink focus-visible:outline-none focus-visible:border-ink"
                >
                  {allNamedPeople.map((p) => (
                    <option key={p.index} value={p.index}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isMutual}
                    onChange={(e) => setIsMutual(e.target.checked)}
                    className="h-4 w-4 rounded border-line-strong accent-crimson"
                  />
                  {b.mutualLabel}
                </label>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleAddExclusion}
                  disabled={selectedGiver === selectedReceiver}
                >
                  <ShieldBan className="h-3.5 w-3.5" />
                  {b.addRule}
                </Button>
              </div>
            </div>

            {exclusions.length === 0 ? (
              <p className="rounded-xl border border-dashed border-line-strong px-4 py-3 text-center text-xs text-muted">
                {b.noExclusionsYet}
              </p>
            ) : (
              <ul className="space-y-1.5">
                {exclusions.map((ex) => {
                  const giver = allNamedPeople[ex.giverIndex]?.name ?? '?'
                  const receiver = allNamedPeople[ex.excludedReceiverIndex]?.name ?? '?'
                  return (
                    <li
                      key={ex.id}
                      className="flex items-center justify-between rounded-lg border border-line bg-surface px-3 py-2 text-sm"
                    >
                      <span className="text-ink">
                        <strong>{giver}</strong>{' '}
                        <span className="text-muted">
                          {ex.mutual ? '↔' : '→'} {b.cannotDraw}{' '}
                        </span>
                        <strong>{receiver}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => removeExclusion(ex.id)}
                        className="rounded p-1 text-muted hover:bg-recessed hover:text-crimson cursor-pointer"
                        aria-label="Remove exclusion"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}

            {/* Live Solvability Indicator */}
            <div
              className={cn(
                'flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-medium',
                isSolvable
                  ? 'bg-pine-soft text-pine'
                  : 'bg-crimson-soft text-crimson'
              )}
            >
              {isSolvable ? (
                <>
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{b.solvableOk}</span>
                </>
              ) : (
                <>
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{b.solvableFail}</span>
                </>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-line pt-4">
              <Button variant="ghost" onClick={() => setStep(2)}>
                <ArrowLeft className="h-4 w-4" />
                {b.backStep}
              </Button>
              <Button
                size="lg"
                onClick={handleCreate}
                disabled={submitting || !isSolvable}
              >
                {submitting ? b.creating : b.createButton}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
