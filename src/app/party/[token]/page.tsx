import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { getCachedOrganizerDashboardData } from '@/lib/party-service'
import { OrganizerDashboardClient } from '@/components/OrganizerDashboardClient'

export const dynamic = 'force-dynamic'

type Props = {
  params: Promise<{ token: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { token } = await params
  const data = await getCachedOrganizerDashboardData(token)
  if (!data) return { title: 'Party Not Found' }
  return {
    title: `${data.party.name} — Organizer Dashboard`,
    robots: { index: false, follow: false },
  }
}

export default async function OrganizerPartyPage({ params }: Props) {
  const { token } = await params
  const data = await getCachedOrganizerDashboardData(token)
  if (!data) notFound()

  return <OrganizerDashboardClient initialData={data} />
}
