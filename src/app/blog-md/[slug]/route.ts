import { faqMarkdown } from '@/server/services/geo.service'
import { getPublicPost } from '@/server/services/post.service'

export async function GET(_request: Request, { params }: RouteContext<'/blog-md/[slug]'>) {
  const { slug } = await params
  const post = await getPublicPost(slug)
  if (!post) {
    return new Response('Artikel tidak ditemukan.', {
      status: 404,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    })
  }
  const excerpt = post.excerpt ? `${post.excerpt}\n\n` : ''
  const body = `# ${post.title}\n\n${excerpt}${post.contentMarkdown}${faqMarkdown(post.faq)}\n`
  return new Response(body, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } })
}
