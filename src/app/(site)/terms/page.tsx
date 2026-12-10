import type { Metadata } from 'next'
import { LegalPage } from '@/components/site/legal-page'

export const metadata: Metadata = {
  title: 'Syarat dan Ketentuan',
  description:
    'Ketentuan berbelanja di Sedarikini: produk dan harga, pesanan dan pembayaran, pengiriman, retur, pesanan khusus, dan akun Google.',
  alternates: { canonical: '/terms' },
}

export default function TermsPage() {
  return <LegalPage name="terms" title="Syarat dan Ketentuan" updated="10 Desember 2026" />
}
