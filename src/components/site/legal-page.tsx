import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { renderMarkdown } from '@/lib/markdown'

type LegalPageProps = { name: 'privacy' | 'terms'; title: string; updated: string }

async function legalHtml(name: LegalPageProps['name']) {
  'use cache'
  const markdown = await readFile(join(process.cwd(), 'content/legal', `${name}.md`), 'utf8')
  return renderMarkdown(markdown)
}

export async function LegalPage({ name, title, updated }: LegalPageProps) {
  const html = await legalHtml(name)
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold">{title}</h1>
      <p className="mt-2 text-sm text-ink/60">Terakhir diperbarui {updated}</p>
      <article
        className="prose-content mt-8 rounded-3xl bg-white p-5 text-[17px] shadow-sm ring-1 ring-black/5 sm:p-10"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  )
}
