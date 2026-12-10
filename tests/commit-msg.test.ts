import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { checkCommitMessage, stripComments } from '../scripts/check-commit-msg.mjs'

const SCRIPT = new URL('../scripts/check-commit-msg.mjs', import.meta.url).pathname

describe('checkCommitMessage', () => {
  it('accepts a conventional subject with a body', () => {
    expect(
      checkCommitMessage('feat(site): add a floating WhatsApp button\n\nWhy it helps.')
    ).toEqual([])
  })

  it('rejects an AI co-author trailer', () => {
    const message = 'fix(blog): keep the title\n\nCo-Authored-By: Claude <noreply@anthropic.com>'
    expect(checkCommitMessage(message)).toContain(
      'remove Co-Authored-By trailers and AI attribution'
    )
  })

  it('rejects long, capitalised, or untyped subjects', () => {
    expect(checkCommitMessage(`feat(site): ${'a'.repeat(70)}`)).toHaveLength(1)
    expect(checkCommitMessage('feat(store): Pebisnice-style storefront')).toHaveLength(1)
    expect(checkCommitMessage('Initial commit')).toHaveLength(1)
    expect(checkCommitMessage('docs: add the ADR.')).toEqual(['subject must not end with a period'])
  })

  it('requires a blank line after the subject', () => {
    expect(checkCommitMessage('fix(api): answer 400\nBody without a gap.')).toEqual([
      'leave a blank line after the subject',
    ])
  })

  it('rejects a "Generated with Claude" line', () => {
    const message = 'docs: add the openapi file\n\nGenerated with [Claude Code](https://claude.com)'
    expect(checkCommitMessage(message)).toContain(
      'remove Co-Authored-By trailers and AI attribution'
    )
  })

  it('strips git comment lines only when asked to', () => {
    expect(stripComments('fix: a\n\n# Please enter the message\nbody')).toBe('fix: a\n\nbody')
    expect(checkCommitMessage('fix(api): keep the hash\n#123 is the issue')).toEqual([
      'leave a blank line after the subject',
    ])
  })
})

describe('check-commit-msg --range', { timeout: 30_000 }, () => {
  const repo = mkdtempSync(join(tmpdir(), 'commit-msg-'))
  const git = (...args: string[]) =>
    execFileSync('git', ['-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...args], {
      cwd: repo,
      encoding: 'utf8',
    })
  git('init', '-q')
  git(
    '-c',
    'user.name=t',
    '-c',
    'user.email=t@example.com',
    'commit',
    '-q',
    '--allow-empty',
    '-m',
    'chore: start'
  )
  const run = () =>
    spawnSync('node', [SCRIPT, '--range', 'HEAD~1..HEAD'], { cwd: repo, encoding: 'utf8' })
  const commit = (message: string) =>
    git(
      '-c',
      'user.name=t',
      '-c',
      'user.email=t@example.com',
      'commit',
      '-q',
      '--allow-empty',
      '--cleanup=verbatim',
      '-m',
      message
    )

  afterAll(() => rmSync(repo, { recursive: true, force: true }))

  it('passes a valid commit', () => {
    commit('feat(api): add the openapi file\n\nWhy it helps.')
    expect(run().status).toBe(0)
  })

  it('keeps # lines in commit bodies, so a missing blank line still fails', () => {
    commit('fix(api): keep issue refs\n#42 was the report')
    const result = run()
    expect(result.status).toBe(1)
    expect(result.stderr).toContain('leave a blank line after the subject')
  })
})
