import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatBudget(amount: string | number | null | undefined, currency = 'IDR'): string | null {
  if (amount === null || amount === undefined || amount === '') return null
  const numeric = typeof amount === 'number' ? amount : Number(amount)
  if (!Number.isFinite(numeric) || numeric <= 0) return null

  try {
    const locale = currency === 'IDR' ? 'id-ID' : 'en-US'
    const hasFraction = numeric % 1 !== 0
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: hasFraction ? 2 : 0,
      maximumFractionDigits: hasFraction ? 2 : 0,
    }).format(numeric)
  } catch {
    return `${currency} ${numeric.toLocaleString()}`
  }
}

export function formatEventDate(dateStr: string | null | undefined, locale: 'en' | 'id' = 'en'): string | null {
  if (!dateStr) return null
  const parts = dateStr.split('-').map(Number)
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr
  const date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]))
  return new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date)
}

export function daysUntilDate(dateStr: string | null | undefined): number | null {
  if (!dateStr) return null
  const parts = dateStr.split('-').map(Number)
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null
  const now = new Date()
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  const targetUtc = Date.UTC(parts[0], parts[1] - 1, parts[2])
  return Math.round((targetUtc - todayUtc) / (1000 * 60 * 60 * 24))
}
