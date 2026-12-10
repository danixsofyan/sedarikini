import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { renderMarkdown } from '../src/lib/markdown-options.mjs'

export const LIMITS = {
  title: [20, 70],
  metaTitle: [30, 60],
  metaDescription: [120, 160],
  excerpt: [70, 200],
  slug: [3, 75],
  words: 600,
  introWords: [25, 90],
  faq: 3,
}

const between = (value, [min, max]) => value >= min && value <= max
const words = (text) => text.split(/\s+/).filter(Boolean).length

function headingErrors(body) {
  const errors = []
  let level = 1
  for (const line of body.split('\n')) {
    const match = line.match(/^(#{1,6})\s+\S/)
    if (!match) continue
    const next = match[1].length
    if (next === 1) errors.push('the body must not contain an H1; the title is the H1')
    else if (next > level + 1) errors.push(`heading skips a level: "${line.trim()}"`)
    level = next
  }
  if (!/^##\s/m.test(body)) errors.push('the body needs at least one H2')
  return errors
}

function lengthErrors(post) {
  const checks = [
    ['title', post.title.length, LIMITS.title],
    ['meta_title', post.metaTitle.length, LIMITS.metaTitle],
    ['meta_description', post.metaDescription.length, LIMITS.metaDescription],
    ['excerpt', post.excerpt.length, LIMITS.excerpt],
    ['slug', post.slug.length, LIMITS.slug],
  ]
  return checks
    .filter(([, value, range]) => !between(value, range))
    .map(([key, value, [min, max]]) => `${key} has ${value} characters; keep it ${min}–${max}`)
}

function contentErrors(post) {
  const errors = []
  const intro = post.contentMarkdown.split(/\n\s*\n/)[0] ?? ''
  if (/^#/.test(intro.trim())) errors.push('start the body with a direct-answer paragraph')
  else if (!between(words(intro), LIMITS.introWords))
    errors.push(
      `the opening paragraph has ${words(intro)} words; keep it ${LIMITS.introWords.join('–')}`
    )
  if (words(post.contentMarkdown) < LIMITS.words)
    errors.push(`the body has ${words(post.contentMarkdown)} words; write at least ${LIMITS.words}`)
  if (post.faq.length < LIMITS.faq) errors.push(`add at least ${LIMITS.faq} FAQ entries`)
  return errors
}

export function postErrors(post) {
  return [...headingErrors(post.contentMarkdown), ...lengthErrors(post), ...contentErrors(post)]
}

export function duplicateErrors(posts) {
  const errors = []
  for (const key of ['title', 'metaTitle', 'metaDescription']) {
    const seen = new Map()
    for (const post of posts) {
      const other = seen.get(post[key])
      if (other) errors.push(`${post.slug}: ${key} duplicates ${other}`)
      seen.set(post[key], post.slug)
    }
  }
  return errors
}

const scalar = (raw) => {
  const value = raw.trim()
  if (value.startsWith('"')) return JSON.parse(value)
  if (value.startsWith("'")) return value.slice(1, -1).replaceAll("''", "'")
  return value
}

function parseFrontmatter(text, file) {
  const match = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/)
  if (!match) throw new Error(`${file}: missing frontmatter`)
  const data = {}
  let list = null
  let item = null
  for (const line of match[1].split('\n')) {
    if (!line.trim()) continue
    let m
    if ((m = line.match(/^(\w+):\s*(.*)$/))) {
      item = null
      list = m[2] ? null : (data[m[1]] = [])
      if (m[2]) data[m[1]] = scalar(m[2])
    } else if (list && (m = line.match(/^\s+-\s+(\w+):\s+(.+)$/))) {
      item = { [m[1]]: scalar(m[2]) }
      list.push(item)
    } else if (list && (m = line.match(/^\s+-\s+(.+)$/))) {
      item = null
      list.push(scalar(m[1]))
    } else if (item && (m = line.match(/^\s+(\w+):\s+(.+)$/))) {
      item[m[1]] = scalar(m[2])
    } else {
      throw new Error(`${file}: unsupported frontmatter line: ${line}`)
    }
  }
  return { data, body: match[2].trim() }
}

function readLists(data, fail) {
  const products = data.products ?? []
  if (!Array.isArray(products) || products.some((slug) => typeof slug !== 'string'))
    fail('products must be a list of slugs')
  const faq = data.faq ?? []
  if (
    !Array.isArray(faq) ||
    faq.some((entry) => typeof entry?.question !== 'string' || typeof entry?.answer !== 'string')
  )
    fail('faq must be a list of {question, answer}')
  return { products, faq }
}

function readCover(data, fail) {
  if (!data.cover) return null
  if (!/^[0-9a-f-]{36}\.webp$/.test(data.cover)) fail('cover must be an uploaded <uuid>.webp key')
  const [width, height, size] = [data.cover_width, data.cover_height, data.cover_size].map(Number)
  if (![width, height, size].every((value) => Number.isInteger(value) && value > 0))
    fail('cover_width, cover_height and cover_size must be positive integers')
  return { key: data.cover, width, height, size }
}

function loadPost(dir, file) {
  const { data, body } = parseFrontmatter(readFileSync(join(dir, file), 'utf8'), file)
  const fail = (message) => {
    throw new Error(`${file}: ${message}`)
  }
  for (const key of ['title', 'slug', 'excerpt', 'meta_title', 'meta_description', 'published_at'])
    if (typeof data[key] !== 'string' || !data[key]) fail(`${key} is required`)
  if (`${data.slug}.md` !== file) fail('slug must match the file name')
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(data.slug)) fail('slug must be kebab-case')
  const publishedAt = new Date(data.published_at)
  if (Number.isNaN(publishedAt.getTime())) fail('published_at is not a valid date')
  const { products, faq } = readLists(data, fail)
  return {
    slug: data.slug,
    title: data.title,
    excerpt: data.excerpt,
    metaTitle: data.meta_title,
    metaDescription: data.meta_description,
    publishedAt,
    products,
    faq: faq.map(({ question, answer }) => ({ question, answer })),
    contentMarkdown: body,
    contentHtml: renderMarkdown(body),
    cover: readCover(data, fail),
  }
}

export function loadPosts(dir) {
  const posts = readdirSync(dir)
    .filter((file) => file.endsWith('.md'))
    .sort()
    .map((file) => loadPost(dir, file))
  const errors = [
    ...posts.flatMap((post) => postErrors(post).map((error) => `${post.slug}: ${error}`)),
    ...duplicateErrors(posts),
  ]
  if (errors.length) throw new Error(`Article rules failed:\n${errors.join('\n')}`)
  return posts
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [dir = 'content/posts'] = process.argv.slice(2)
  process.stdout.write(`${loadPosts(dir).length} articles follow the rules\n`)
}
