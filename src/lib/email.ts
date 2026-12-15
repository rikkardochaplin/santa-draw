import nodemailer, { type Transporter } from 'nodemailer'
import { and, asc, eq } from 'drizzle-orm'
import { getDb } from '@/db'
import { assignments, parties, participants, wishlistItems } from '@/db/schema'

export interface WishlistEmailItem {
  title: string
  url: string | null
  priceHint: string | null
  notes: string | null
}

export interface SendWishlistEmailParams {
  toEmail: string
  santaName: string
  gifteeName: string
  partyName: string
  partyCode: string
  portalUrl: string | null
  reason: 'item_added' | 'item_updated' | 'manual_linked'
  highlightItem?: WishlistEmailItem
  allItems: WishlistEmailItem[]
}

export interface EmailSendResult {
  sent: boolean
  mode: 'smtp' | 'console' | 'skipped' | 'error'
  error?: string
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function getSmtpConfig() {
  const gmailUser = process.env.GMAIL_USER?.trim()
  const gmailPass = process.env.GMAIL_APP_PASSWORD?.trim()
  if (gmailUser && gmailPass) {
    return {
      from: process.env.EMAIL_FROM?.trim() || `SantaDraw Secret Santa <${gmailUser}>`,
      transport: {
        service: 'gmail',
        auth: {
          user: gmailUser,
          pass: gmailPass,
        },
      },
    }
  }

  const smtpHost = process.env.SMTP_HOST?.trim()
  const smtpUser = process.env.SMTP_USER?.trim()
  const smtpPass = process.env.SMTP_PASS?.trim()
  if (smtpHost && smtpUser && smtpPass) {
    const port = Number(process.env.SMTP_PORT || '587')
    return {
      from: process.env.EMAIL_FROM?.trim() || `SantaDraw Secret Santa <${smtpUser}>`,
      transport: {
        host: smtpHost,
        port,
        secure: port === 465,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      },
    }
  }

  return null
}

export function isEmailConfigured(): boolean {
  return getSmtpConfig() !== null
}

function buildWishlistEmailContent(params: SendWishlistEmailParams): {
  subject: string
  text: string
  html: string
} {
  const { santaName, gifteeName, partyName, partyCode, portalUrl, reason, highlightItem, allItems } =
    params

  const subject =
    reason === 'manual_linked'
      ? `🎁 Wishlist ${gifteeName} untuk Secret Santa "${partyName}"`
      : reason === 'item_updated'
        ? `🎁 ${gifteeName} mengupdate wishlist Secret Santa (${partyName})`
        : `🎁 ${gifteeName} baru saja mengisi wishlist Secret Santa (${partyName})!`

  const introLine =
    reason === 'manual_linked'
      ? `${gifteeName} sudah menuliskan wishlist-nya! Ini daftar kado yang mereka inginkan:`
      : reason === 'item_updated'
        ? `${gifteeName} baru saja memperbarui wishlist-nya di acara "${partyName}".`
        : `${gifteeName} baru saja menambahkan item baru ke wishlist-nya di acara "${partyName}"!`

  const textLines: string[] = [
    `Halo ${santaName},`,
    '',
    introLine,
    '',
  ]

  if (highlightItem) {
    textLines.push(
      reason === 'item_updated' ? 'Item yang diupdate:' : 'Item baru ditambahkan:',
      `- ${highlightItem.title}` +
        (highlightItem.priceHint ? ` (${highlightItem.priceHint})` : '') +
        (highlightItem.notes ? ` — ${highlightItem.notes}` : '') +
        (highlightItem.url ? ` [${highlightItem.url}]` : ''),
      ''
    )
  }

  textLines.push(`Daftar lengkap wishlist ${gifteeName} (${allItems.length} item):`)
  allItems.forEach((item, idx) => {
    textLines.push(
      `${idx + 1}. ${item.title}` +
        (item.priceHint ? ` (${item.priceHint})` : '') +
        (item.notes ? ` — ${item.notes}` : '') +
        (item.url ? `\n   Link: ${item.url}` : '')
    )
  })

  if (portalUrl) {
    textLines.push('', `Buka halaman Secret Santa kamu untuk lihat detail & chat anonim:`, portalUrl)
  }

  textLines.push(
    '',
    `Kode acara: ${partyCode}`,
    'Pesan ini dikirim otomatis. Identitas kamu sebagai Secret Santa tetap dirahasiakan!'
  )

  const itemsHtml = allItems
    .map((item) => {
      const priceBadge = item.priceHint
        ? `<span style="display:inline-block;margin-left:8px;padding:2px 8px;border-radius:999px;background:#f4efe6;color:#7a5b28;font-size:12px;font-family:monospace;">${escapeHtml(item.priceHint)}</span>`
        : ''
      const notesHtml = item.notes
        ? `<div style="margin-top:4px;font-size:13px;color:#57534e;">${escapeHtml(item.notes)}</div>`
        : ''
      const linkHtml = item.url
        ? `<div style="margin-top:6px;"><a href="${escapeHtml(item.url)}" style="color:#1b4d3e;font-size:13px;font-weight:600;text-decoration:underline;">Lihat link produk &rarr;</a></div>`
        : ''
      return `<li style="margin-bottom:10px;padding:12px 14px;border:1px solid #e7e0d4;border-radius:10px;background:#ffffff;list-style:none;">
        <div style="font-weight:600;font-size:15px;color:#1c1917;">${escapeHtml(item.title)}${priceBadge}</div>
        ${notesHtml}
        ${linkHtml}
      </li>`
    })
    .join('')

  const highlightHtml = highlightItem
    ? `<div style="margin:18px 0;padding:14px 16px;border-left:4px solid #b4232c;border-radius:8px;background:#fdf2f2;">
        <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#b4232c;">
          ${reason === 'item_updated' ? 'Baru Diupdate' : 'Baru Ditambahkan'}
        </div>
        <div style="margin-top:4px;font-size:16px;font-weight:700;color:#1c1917;">
          ${escapeHtml(highlightItem.title)}
          ${highlightItem.priceHint ? `<span style="font-weight:500;font-size:13px;color:#57534e;"> (${escapeHtml(highlightItem.priceHint)})</span>` : ''}
        </div>
        ${highlightItem.notes ? `<div style="margin-top:4px;font-size:13px;color:#57534e;">${escapeHtml(highlightItem.notes)}</div>` : ''}
        ${highlightItem.url ? `<div style="margin-top:6px;"><a href="${escapeHtml(highlightItem.url)}" style="color:#b4232c;font-size:13px;font-weight:600;">Buka link produk &rarr;</a></div>` : ''}
      </div>`
    : ''

  const ctaHtml = portalUrl
    ? `<div style="margin-top:24px;text-align:center;">
        <a href="${escapeHtml(portalUrl)}" style="display:inline-block;padding:12px 24px;border-radius:10px;background:#1b4d3e;color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;">
          Buka Halaman Secret Santa Saya
        </a>
      </div>`
    : ''

  const html = `<!DOCTYPE html>
<html>
  <body style="margin:0;padding:24px;background:#f7f3ec;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1c1917;">
    <div style="max-width:560px;margin:0 auto;background:#fffdf9;border:1px solid #e7e0d4;border-radius:16px;overflow:hidden;">
      <div style="height:6px;background:linear-gradient(90deg,#b4232c 0%,#1b4d3e 50%,#b8862d 100%);"></div>
      <div style="padding:28px 24px;">
        <div style="font-size:12px;font-weight:600;letter-spacing:0.1em;text-transform:uppercase;color:#1b4d3e;">
          Secret Santa &middot; ${escapeHtml(partyName)}
        </div>
        <h1 style="margin:10px 0 8px;font-size:22px;line-height:1.3;color:#1c1917;">
          Halo ${escapeHtml(santaName)}! 🎄
        </h1>
        <p style="margin:0;font-size:14px;line-height:1.6;color:#57534e;">
          ${escapeHtml(introLine)}
        </p>

        ${highlightHtml}

        <div style="margin-top:20px;">
          <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#57534e;margin-bottom:10px;">
            Daftar Wishlist ${escapeHtml(gifteeName)} (${allItems.length} item)
          </div>
          <ul style="margin:0;padding:0;">
            ${itemsHtml}
          </ul>
        </div>

        ${ctaHtml}

        <p style="margin:24px 0 0;padding-top:16px;border-top:1px solid #e7e0d4;font-size:12px;line-height:1.5;color:#78716c;">
          Kode acara: <strong>${escapeHtml(partyCode)}</strong> &middot; Identitas kamu sebagai Secret Santa tetap rahasia — ${escapeHtml(gifteeName)} tidak mengetahui siapa yang menerima email ini.
        </p>
      </div>
    </div>
  </body>
</html>`

  return {
    subject,
    text: textLines.join('\n'),
    html,
  }
}

const globalForMailer = globalThis as unknown as {
  __santadrawMailer?: { key: string; transporter: Transporter }
}

function getPooledTransporter(config: NonNullable<ReturnType<typeof getSmtpConfig>>): Transporter {
  const key = JSON.stringify(config.transport)
  if (globalForMailer.__santadrawMailer?.key === key) {
    return globalForMailer.__santadrawMailer.transporter
  }
  const transporter = nodemailer.createTransport({
    ...config.transport,
    pool: true,
    maxConnections: 3,
    maxMessages: 50,
  })
  globalForMailer.__santadrawMailer = { key, transporter }
  return transporter
}

export async function sendWishlistEmail(params: SendWishlistEmailParams): Promise<EmailSendResult> {
  if (!params.toEmail || params.allItems.length === 0) {
    return { sent: false, mode: 'skipped' }
  }

  const content = buildWishlistEmailContent(params)
  const smtp = getSmtpConfig()

  if (!smtp) {
    console.info(
      [
        '================ [SantaDraw Email Preview (SMTP not configured)] ================',
        `To: ${params.toEmail}`,
        `Subject: ${content.subject}`,
        '---',
        content.text,
        '=================================================================================',
      ].join('\n')
    )
    return { sent: false, mode: 'console' }
  }

  try {
    const transporter = getPooledTransporter(smtp)
    await transporter.sendMail({
      from: smtp.from,
      to: params.toEmail,
      subject: content.subject,
      text: content.text,
      html: content.html,
    })
    return { sent: true, mode: 'smtp' }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown SMTP error'
    console.error('[Email] Failed to send wishlist notification:', message)
    return { sent: false, mode: 'error', error: message }
  }
}

/**
 * Finds the Secret Santa (giver) assigned to `gifteeParticipantId`, fetches the giftee's
 * current wishlist, and emails the Santa if they have an email address on file.
 */
export async function notifySantaOfGifteeWishlist(options: {
  partyId: number
  gifteeParticipantId: number
  reason: 'item_added' | 'item_updated' | 'manual_linked'
  highlightItem?: WishlistEmailItem
  origin?: string | null
}): Promise<EmailSendResult> {
  try {
    const db = await getDb()

    const [assignment] = await db
      .select()
      .from(assignments)
      .where(
        and(
          eq(assignments.partyId, options.partyId),
          eq(assignments.receiverId, options.gifteeParticipantId)
        )
      )
      .limit(1)

    if (!assignment) {
      return { sent: false, mode: 'skipped' }
    }

    const [santaRows, gifteeRows, partyRows, items] = await Promise.all([
      db.select().from(participants).where(eq(participants.id, assignment.giverId)).limit(1),
      db.select().from(participants).where(eq(participants.id, options.gifteeParticipantId)).limit(1),
      db.select().from(parties).where(eq(parties.id, options.partyId)).limit(1),
      db
        .select({
          title: wishlistItems.title,
          url: wishlistItems.url,
          priceHint: wishlistItems.priceHint,
          notes: wishlistItems.notes,
        })
        .from(wishlistItems)
        .where(eq(wishlistItems.participantId, options.gifteeParticipantId))
        .orderBy(asc(wishlistItems.id)),
    ])

    const santa = santaRows[0]
    const giftee = gifteeRows[0]
    const party = partyRows[0]

    if (!santa || !santa.email || !giftee || !party || items.length === 0) {
      return { sent: false, mode: 'skipped' }
    }

    const baseUrl =
      options.origin?.replace(/\/$/, '') ||
      process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, '') ||
      null
    const portalUrl = baseUrl ? `${baseUrl}/p/${santa.accessToken}` : null

    return await sendWishlistEmail({
      toEmail: santa.email,
      santaName: santa.name,
      gifteeName: giftee.name,
      partyName: party.name,
      partyCode: party.code,
      portalUrl,
      reason: options.reason,
      highlightItem: options.highlightItem,
      allItems: items,
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    console.error('[Email] notifySantaOfGifteeWishlist error:', message)
    return { sent: false, mode: 'error', error: message }
  }
}
