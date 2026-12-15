import { z } from 'zod'

export const SUPPORTED_CURRENCIES = ['IDR', 'USD', 'EUR', 'GBP', 'SGD', 'AUD', 'MYR', 'JPY'] as const
export const DRAW_MODES = ['auto', 'manual'] as const

const safeOptionalEmail = z
  .string()
  .trim()
  .max(200)
  .refine((val) => val === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val), {
    message: 'Invalid email format',
  })
  .optional()
  .nullable()

const safeOptionalDate = z
  .string()
  .trim()
  .refine((val) => val === '' || /^\d{4}-\d{2}-\d{2}$/.test(val), {
    message: 'Date must be YYYY-MM-DD',
  })
  .optional()
  .nullable()

export const createPartySchema = z.object({
  name: z.string().trim().min(2, 'Party name is required').max(120),
  organizerName: z.string().trim().min(1, 'Organizer name is required').max(80),
  organizerEmail: safeOptionalEmail,
  eventDate: safeOptionalDate,
  budgetAmount: z.union([z.number().nonnegative().max(1_000_000_000), z.string().trim(), z.null()]).optional(),
  budgetCurrency: z.enum(SUPPORTED_CURRENCIES).default('IDR'),
  location: z.string().trim().max(160).optional().nullable(),
  notes: z.string().trim().max(1200).optional().nullable(),
  drawMode: z.enum(DRAW_MODES).default('auto'),
  participants: z
    .array(
      z.object({
        name: z.string().trim().min(1, 'Participant name is required').max(80),
        email: safeOptionalEmail,
      })
    )
    .min(2, 'Add at least 2 other participants (3 total including organizer)')
    .max(100),
  exclusions: z
    .array(
      z.object({
        giverIndex: z.number().int().min(0),
        excludedReceiverIndex: z.number().int().min(0),
        mutual: z.boolean().optional(),
      })
    )
    .max(500)
    .optional()
    .default([]),
})

export const updatePartySchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  eventDate: safeOptionalDate,
  budgetAmount: z.union([z.number().nonnegative().max(1_000_000_000), z.string().trim(), z.null()]).optional(),
  budgetCurrency: z.enum(SUPPORTED_CURRENCIES).optional(),
  location: z.string().trim().max(160).optional().nullable(),
  notes: z.string().trim().max(1200).optional().nullable(),
  drawMode: z.enum(DRAW_MODES).default('auto'),
})

export const addParticipantSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(80),
  email: safeOptionalEmail,
})

export const updateParticipantSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  email: safeOptionalEmail,
})

export const addExclusionSchema = z.object({
  giverId: z.number().int().positive(),
  excludedReceiverId: z.number().int().positive(),
  mutual: z.boolean().optional().default(true),
})

export const createWishlistItemSchema = z.object({
  title: z.string().trim().min(1, 'Item title is required').max(140),
  url: z.string().trim().max(500).optional().nullable(),
  priceHint: z.string().trim().max(60).optional().nullable(),
  notes: z.string().trim().max(400).optional().nullable(),
})

export const updateWishlistItemSchema = z.object({
  title: z.string().trim().min(1).max(140).optional(),
  url: z.string().trim().max(500).optional().nullable(),
  priceHint: z.string().trim().max(60).optional().nullable(),
  notes: z.string().trim().max(400).optional().nullable(),
})

export const sendMessageSchema = z.object({
  channel: z.enum(['to_giftee', 'to_santa']),
  body: z.string().trim().min(1, 'Message cannot be empty').max(600),
})

export const setManualAssignmentSchema = z.object({
  receiverId: z.number().int().positive(),
  email: safeOptionalEmail,
})

export const updateSelfProfileSchema = z.object({
  email: safeOptionalEmail,
})

export function parseBudgetAmount(raw: string | number | null | undefined): string | null {
  if (raw === null || raw === undefined || raw === '') return null
  const num = typeof raw === 'number' ? raw : Number(String(raw).replace(/,/g, '').trim())
  if (!Number.isFinite(num) || num < 0) return null
  if (num === 0) return null
  return num.toFixed(2)
}
