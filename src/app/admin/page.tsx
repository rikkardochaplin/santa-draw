import type { Metadata } from 'next'
import { AdminDashboardClient } from '@/components/AdminDashboardClient'
import { ensureSuperAdminSeeded, getAdminSession } from '@/lib/admin-auth'
import { getAdminOverviewData } from '@/lib/admin-service'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Admin Console · SantaDraw',
  robots: { index: false, follow: false },
}

export default async function AdminPage() {
  await ensureSuperAdminSeeded()
  const session = await getAdminSession()

  if (!session) {
    return <AdminDashboardClient initialAdmin={null} initialData={null} />
  }

  const overview = await getAdminOverviewData()
  return (
    <AdminDashboardClient
      initialAdmin={{ email: session.email, role: session.role }}
      initialData={overview}
    />
  )
}
