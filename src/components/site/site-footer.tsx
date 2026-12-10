import Image from 'next/image'
import Link from 'next/link'
import { SocialLinks } from '@/components/site/social-links'

type FooterProps = {
  storeName: string
  tagline: string
  whatsappNumber: string | null
  posts: { slug: string; title: string }[]
}

function FooterCta() {
  return (
    <div className="flex flex-col items-start justify-between gap-4 border-b border-white/10 py-10 sm:flex-row sm:items-center">
      <div>
        <p className="text-xl font-bold text-white">
          Sekali beli, dipakai <span className="text-lime">bertahun-tahun.</span>
        </p>
        <p className="mt-1">Hemat untuk dompet, ringan untuk bumi.</p>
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

export function SiteFooter({ storeName, tagline, whatsappNumber, posts }: FooterProps) {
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
          <FooterColumn title="Belanja">
            <FooterLink href="/products">Semua produk</FooterLink>
            <FooterLink href="/products?cart=1">Keranjang</FooterLink>
          </FooterColumn>
          <FooterColumn title="Artikel">
            {posts.slice(0, 3).map((post) => (
              <FooterLink key={post.slug} href={`/blog/${post.slug}`}>
                {post.title}
              </FooterLink>
            ))}
            <FooterLink href="/blog">Semua artikel →</FooterLink>
          </FooterColumn>
          <FooterColumn title="Hubungi kami">
            {whatsappNumber && (
              <li>
                <a
                  className="hover:text-lime"
                  href={`https://wa.me/${whatsappNumber}`}
                  rel="noopener"
                >
                  WhatsApp +{whatsappNumber}
                </a>
              </li>
            )}
            <li>
              <a
                className="hover:text-lime"
                href="https://www.instagram.com/sedarikini/"
                target="_blank"
                rel="noopener"
              >
                Instagram @sedarikini
              </a>
            </li>
            <li>Bandung Barat, Jawa Barat</li>
          </FooterColumn>
        </div>
        <p className="border-t border-white/10 py-6 text-xs text-white/60">
          © {storeName}. Produk rumah tangga reusable.
        </p>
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
