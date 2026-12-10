import { MapPin } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { LottieOrnament } from '@/components/site/lottie-ornament'
import { BrandIcon, INSTAGRAM, SocialLinks, WHATSAPP_PATH } from '@/components/site/social-links'

type FooterProps = {
  storeName: string
  tagline: string
  whatsappNumber: string | null
  posts: { slug: string; title: string }[]
  categories: string[]
}

function FooterCta() {
  return (
    <div className="flex flex-col items-start justify-between gap-4 border-b border-white/10 py-10 sm:flex-row sm:items-center">
      <div className="flex items-center gap-4">
        <LottieOrnament name="eco-white" className="size-16 shrink-0 sm:size-20" />
        <div>
          <p className="text-xl font-bold text-white">
            Sekali beli, dipakai <span className="text-lime">bertahun-tahun.</span>
          </p>
          <p className="mt-1">Hemat untuk dompet, ringan untuk bumi.</p>
        </div>
      </div>
      <Link
        href="/products"
        className="rounded-full bg-lime px-6 py-3 font-semibold text-brand hover:opacity-90"
      >
        Belanja sekarang
      </Link>
    </div>
  )
}

const CONTACT_LINK = 'flex items-center gap-2 hover:text-lime'
const MAPS_URL = 'https://maps.app.goo.gl/5sgwx8CpBfyQ3k8D7'

function ShopColumn({ categories }: { categories: string[] }) {
  return (
    <FooterColumn title="Belanja">
      {categories.slice(0, 3).map((name) => (
        <FooterLink key={name} href={`/products?${new URLSearchParams({ category: name })}`}>
          {name}
        </FooterLink>
      ))}
      <FooterLink href="/products">Semua produk</FooterLink>
    </FooterColumn>
  )
}

function ContactColumn({ whatsappNumber }: { whatsappNumber: string | null }) {
  return (
    <FooterColumn title="Hubungi kami">
      {whatsappNumber && (
        <li>
          <a
            className={CONTACT_LINK}
            href={`https://wa.me/${whatsappNumber}`}
            rel="noopener"
            aria-label={`WhatsApp +${whatsappNumber}`}
          >
            <BrandIcon path={WHATSAPP_PATH} className="size-4 shrink-0" />+{whatsappNumber}
          </a>
        </li>
      )}
      <li>
        <a
          className={CONTACT_LINK}
          href={INSTAGRAM.url}
          target="_blank"
          rel="noopener"
          aria-label="Instagram @sedarikini"
        >
          <BrandIcon path={INSTAGRAM.path} className="size-4 shrink-0" />
          @sedarikini
        </a>
      </li>
      <li>
        <a className={CONTACT_LINK} href={MAPS_URL} target="_blank" rel="noopener">
          <MapPin className="size-4 shrink-0" aria-hidden />
          Bandung Barat, Jawa Barat
        </a>
      </li>
    </FooterColumn>
  )
}

export function SiteFooter({ storeName, tagline, whatsappNumber, posts, categories }: FooterProps) {
  return (
    <footer className="bg-brand text-sm text-white/75">
      <div className="mx-auto max-w-6xl px-4">
        <FooterCta />
        <div className="grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1.4fr_1fr]">
          <div>
            <Image src="/logo.png" alt={storeName} width={110} height={39} />
            <p className="mt-4 max-w-xs">{tagline}</p>
            <SocialLinks className="mt-3 -ml-2 text-white" />
          </div>
          <ShopColumn categories={categories} />
          <FooterColumn title="Artikel">
            {posts.slice(0, 3).map((post) => (
              <FooterLink key={post.slug} href={`/blog/${post.slug}`}>
                {post.title}
              </FooterLink>
            ))}
            <FooterLink href="/blog">Semua artikel →</FooterLink>
          </FooterColumn>
          <ContactColumn whatsappNumber={whatsappNumber} />
        </div>
        <div className="flex flex-wrap justify-between gap-3 border-t border-white/10 py-6 text-xs text-white/60">
          <p>© {storeName}. Perlengkapan pakai ulang untuk diri, bayi, dan rumah.</p>
          <p className="flex gap-4">
            <Link href="/privacy" className="hover:text-lime">
              Kebijakan Privasi
            </Link>
            <Link href="/terms" className="hover:text-lime">
              Syarat dan Ketentuan
            </Link>
          </p>
        </div>
      </div>
    </footer>
  )
}

function FooterColumn({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="font-semibold text-white">{title}</p>
      <ul className="mt-3 space-y-2">{children}</ul>
    </div>
  )
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <li>
      <Link href={href} className="line-clamp-2 hover:text-lime">
        {children}
      </Link>
    </li>
  )
}
