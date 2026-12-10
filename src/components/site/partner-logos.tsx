import Image from 'next/image'
import { mediaUrl } from '@/lib/media-url'
import type { HomeImage } from '@/server/services/settings.service'

export function PartnerLogos({ partners }: { partners: (HomeImage & { name: string })[] }) {
  if (!partners.length) return null
  return (
    <section className="bg-lime/15">
      <div className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="text-center text-2xl font-bold">Dipercaya untuk pesanan khusus</h2>
        <p className="mx-auto mt-2 max-w-xl text-center text-ink/70">
          Merek yang pernah memesan produk khusus dari Sedarikini.
        </p>
        <ul className="mt-8 grid grid-cols-2 items-center gap-x-8 gap-y-6 sm:grid-cols-3 md:grid-cols-5">
          {partners.map((partner) => (
            <li key={partner.name} className="flex h-16 items-center justify-center">
              <Image
                src={mediaUrl(partner.key)}
                alt={partner.name}
                width={partner.width}
                height={partner.height}
                sizes="(min-width: 768px) 160px, 40vw"
                className="max-h-16 w-auto object-contain"
              />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
