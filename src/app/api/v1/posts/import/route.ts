import { join } from 'node:path'
import { revalidateTag } from 'next/cache'
import { NextResponse } from 'next/server'
import { connect } from '../../../../../../scripts/db.mjs'
import { importPosts } from '../../../../../../scripts/import-posts.mjs'
import { loadPosts } from '../../../../../../scripts/posts.mjs'
import { env } from '@/lib/env'
import { requestLogger } from '@/lib/logger'
import { requestId } from '@/lib/request'
import { handleRouteError, rejectWithoutCronSecret } from '@/server/http/respond'
import { POSTS_TAG } from '@/server/services/post.service'

export const maxDuration = 60

/**
 * Imports the articles in content/posts of this deployment into the database, then refreshes the
 * blog cache. Same work as the Content sync workflow, without GitHub Actions. `?dry_run=1` rolls back.
 */
export async function POST(request: Request) {
  const rejected = rejectWithoutCronSecret(request)
  if (rejected) return rejected
  const dryRun = new URL(request.url).searchParams.get('dry_run') === '1'
  const started = Date.now()
  const sql = connect(env.DATABASE_URL)
  try {
    const results = await importPosts(sql, loadPosts(join(process.cwd(), 'content/posts')), {
      dryRun,
    })
    if (!dryRun) revalidateTag(POSTS_TAG, 'max')
    requestLogger(requestId(request.headers)).info(
      {
        event: 'posts.import',
        count: results.length,
        dry_run: dryRun,
        duration_ms: Date.now() - started,
      },
      'articles imported'
    )
    return NextResponse.json(
      { data: { imported: results.length, dryRun } },
      { headers: { 'Cache-Control': 'no-store' } }
    )
  } catch (error) {
    return handleRouteError(error, 'posts.import', request)
  } finally {
    await sql.end()
  }
}
