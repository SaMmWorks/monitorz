import type { Metadata } from 'next'
import { LoginForm } from '@/components/login-form'

export const metadata: Metadata = {
  title: 'Device Portal — Login',
  robots: { index: false, follow: false },
}

export default function Page() {
  return <LoginForm />
}