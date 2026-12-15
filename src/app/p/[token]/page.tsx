import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { getCachedParticipantPortalData } from '@/lib/party-service'
import { ParticipantPortalClient } from '@/components/ParticipantPortalClient'

export const dynamic = 'force-dynamic'

type Props = {
  params: Promise<{ token: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { token } = await params
  const data = await getCachedParticipantPortalData(token)
  if (!data) return { title: 'Invite Not Found' }
  return {
    title: `${data.me.name} · ${data.party.name}`,
    robots: { index: false, follow: false },
  }
}

export default async function ParticipantPage({ params }: Props) {
  const { token } = await params
  const data = await getCachedParticipantPortalData(token)
  if (!data) notFound()

  return <ParticipantPortalClient initialData={data} />
}
