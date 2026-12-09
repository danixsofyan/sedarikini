import type { Metadata } from 'next'
import { ProductCard } from '@/components/site/product-card'
import { listPublicProducts } from '@/server/services/catalog.service'

export const metadata: Metadata = {
  title: 'Produk',
  description: 'Kapas wajah kain, menspad kain, dan wet bag reusable dari Sedarikini.',
  alternates: { canonical: '/products' },
}

export default async function ProductsPage() {
  const products = await listPublicProducts()
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <h1 className="text-3xl font-bold">Semua produk</h1>
      {products.length === 0 ? (
        <p className="mt-4 text-ink/70">Katalog sedang disiapkan.</p>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.slug} product={product} />
          ))}
        </div>
      )}
    </div>
  )
}
