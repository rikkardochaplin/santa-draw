import type { Metadata } from 'next'
import { Fraunces, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google'
import { LocaleProvider } from '@/components/LocaleProvider'
import { FestiveProvider } from '@/components/FestiveProvider'
import { SnowfallOverlay } from '@/components/SnowfallOverlay'
import './globals.css'

const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-fraunces',
  display: 'swap',
})

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-jakarta',
  display: 'swap',
})

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains',
  display: 'swap',
})

export const metadata: Metadata = {
  title: {
    default: 'SantaDraw — Free Secret Santa Generator & Gift Exchange Organizer',
    template: '%s · SantaDraw',
  },
  description:
    'Organize a private Secret Santa gift exchange in two minutes with zero sign-up. Smart exclusion rules, personal wishlists, wax-seal reveal links, and anonymous Q&A.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${jakarta.variable} ${jetbrains.variable}`}
    >
      <body className="min-h-screen bg-canvas text-ink antialiased">
        <FestiveProvider>
          <LocaleProvider>
            <SnowfallOverlay />
            {children}
          </LocaleProvider>
        </FestiveProvider>
      </body>
    </html>
  )
}
