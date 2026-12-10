import { describe, expect, it } from 'vitest'
import { checkCommitMessage } from '../scripts/check-commit-msg.mjs'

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
})
