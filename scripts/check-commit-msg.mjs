import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const SUBJECT =
  /^(feat|fix|refactor|perf|test|docs|chore|ci|style|revert)(\([a-z0-9-]+\))?!?: [a-z0-9`/"]/
const MAX_SUBJECT = 72
const ATTRIBUTION = /^(co-authored-by:|.*generated with .*claude|.*noreply@anthropic\.com)/im

/** @param {string} message @returns {string[]} */
export function checkCommitMessage(message) {
  const lines = message.split('\n')
  const subject = lines[0] ?? ''
  const problems = []
  if (!SUBJECT.test(subject))
    problems.push('subject must be "<type>(<scope>): <lowercase imperative subject>"')
  if (subject.length > MAX_SUBJECT)
    problems.push(`subject is ${subject.length} characters; the limit is ${MAX_SUBJECT}`)
  if (subject.endsWith('.')) problems.push('subject must not end with a period')
  if (lines.length > 1 && lines[1] !== '') problems.push('leave a blank line after the subject')
  if (ATTRIBUTION.test(lines.join('\n')))
    problems.push('remove Co-Authored-By trailers and AI attribution')
  return problems
}

/** @param {string} text */
export const stripComments = (text) =>
  text
    .split('\n')
    .filter((line) => !line.startsWith('#'))
    .join('\n')

function messagesInRange(range) {
  const out = execFileSync('git', ['log', '--format=%H%x00%B%x01', range], { encoding: 'utf8' })
  return out
    .split('\x01')
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => entry.split('\x00'))
}

function main(args) {
  const entries =
    args[0] === '--range'
      ? messagesInRange(args[1])
      : [['message', stripComments(readFileSync(args[0], 'utf8'))]]
  let failed = false
  for (const [id, message] of entries) {
    const problems = checkCommitMessage(message)
    if (problems.length === 0) continue
    failed = true
    process.stderr.write(`${id.slice(0, 7)} ${message.split('\n')[0]}\n`)
    for (const problem of problems) process.stderr.write(`  - ${problem}\n`)
  }
  process.exit(failed ? 1 : 0)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main(process.argv.slice(2))
