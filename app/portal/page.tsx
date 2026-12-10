import type { Metadata } from 'next'
import { PortalClient } from '@/components/portal/portal-client'

export const metadata: Metadata = {
  title: 'Device Portal',
  robots: { index: false, follow: false },
}

export default function Page() {
  return <PortalClient />
}
