import { getPublicPost } from '@/server/services/post.service'

export async function GET(_request: Request, { params }: RouteContext<'/blog-md/[slug]'>) {
  const { slug } = await params
  const post = await getPublicPost(slug)
  if (!post) return new Response('Not found', { status: 404 })
  const faq = post.faq.map((item) => `\n### ${item.question}\n\n${item.answer}`).join('\n')
  const body = `# ${post.title}\n\n${post.excerpt ? `${post.excerpt}\n\n` : ''}${post.contentMarkdown}${
    faq ? `\n\n## FAQ\n${faq}` : ''
  }\n`
  return new Response(body, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } })
}
