import type { Metadata } from 'next'
import { LegalPage } from '@/components/site/legal-page'

export const metadata: Metadata = {
  title: 'Kebijakan Privasi',
  description:
    'Data pribadi apa yang dikumpulkan Sedarikini, untuk apa dipakai, dengan siapa dibagikan, dan hak kamu atas data tersebut.',
  alternates: { canonical: '/privacy' },
}

export default function PrivacyPage() {
  return <LegalPage name="privacy" title="Kebijakan Privasi" updated="10 Desember 2026" />
}
