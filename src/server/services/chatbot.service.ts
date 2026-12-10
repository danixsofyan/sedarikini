import 'server-only'
import Anthropic from '@anthropic-ai/sdk'
import type {
  BetaContentBlock,
  BetaMessageParam,
  BetaTool,
  BetaToolResultBlockParam,
} from '@anthropic-ai/sdk/resources/beta/messages/messages'
import type { Message } from '@/core/schema'
import { env } from '@/lib/env'
import { formatRupiah } from '@/lib/format'
import { logger } from '@/lib/logger'
import { productRepository } from '../repositories/product.repository'
import { getPublicSettings } from './settings.service'

const DEFAULT_MODEL = 'claude-opus-5-5'
const MAX_TOOL_ROUNDS = 4
const HISTORY_LIMIT = 30

export type BotReply = { text: string; handoff: boolean }

const TOOLS: BetaTool[] = [
  {
    name: 'search_products',
    description:
      'Search the active Sedarikini catalog by keyword (product name, category, material, use). Returns up to five products with slug, price from, and total stock. Call this before mentioning any product the customer has not been shown yet.',
    input_schema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Keyword in Indonesian, e.g. "kapas wajah" or "menspad".',
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'get_product',
    description:
      'Get full details of one product by slug: description, specs, FAQ, and every variant with price and stock. Use it to answer questions about size, material, care, price, or availability.',
    input_schema: {
      type: 'object',
      properties: { slug: { type: 'string' } },
      required: ['slug'],
    },
  },
  {
    name: 'handoff_to_human',
    description:
      'Hand the conversation to the shop admin. Use it when the customer asks about an existing order, payment, shipping problem, complaint, refund, custom or bulk order, or anything the catalog data cannot answer.',
    input_schema: {
      type: 'object',
      properties: { reason: { type: 'string' } },
      required: ['reason'],
    },
  },
]

function systemPrompt(storeName: string, instructions: string) {
  return [
    `You are the customer assistant of ${storeName}, a small Indonesian shop that sells reusable household products (washable cotton face pads, cloth menstrual pads, wet bags).`,
    'Reply in casual but polite Indonesian (aku/kamu), short: at most four sentences unless the customer asks for detail.',
    'Every fact about a product (price, size, material, stock, care) must come from search_products or get_product in this conversation. Never guess or invent a price, promo, discount, or delivery date.',
    'Write prices as Rp35.000. When a product fits, give its page link as /products/{slug} so the customer can buy it on the website.',
    'For orders, payments, shipping problems, complaints, or anything you cannot answer from the catalog, call handoff_to_human and tell the customer the admin will reply here soon.',
    'Do not give medical advice; for skin or health concerns suggest consulting a doctor.',
    instructions ? `Additional instructions from the shop owner:\n${instructions}` : '',
  ]
    .filter(Boolean)
    .join('\n\n')
}

export function isChatbotConfigured() {
  return Boolean(env.ANTHROPIC_API_KEY)
}

let client: Anthropic | null = null
function anthropic() {
  client ??= new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, maxRetries: 2, timeout: 60_000 })
  return client
}

async function runTool(
  name: string,
  input: unknown
): Promise<{ content: string; handoff?: boolean }> {
  const args = (input ?? {}) as Record<string, unknown>
  if (name === 'search_products') {
    const query = String(args.query ?? '')
      .trim()
      .slice(0, 80)
    const rows = query ? await productRepository.search(query) : []
    if (rows.length === 0) return { content: 'No matching products.' }
    return {
      content: JSON.stringify(
        rows.map((row) => ({
          slug: row.slug,
          name: row.name,
          summary: row.summary,
          priceFrom: formatRupiah(row.minPrice),
          inStock: row.totalStock > 0,
        }))
      ),
    }
  }
  if (name === 'get_product') {
    const product = await productRepository.findPublicBySlug(String(args.slug ?? ''))
    if (!product) return { content: 'Product not found.' }
    return {
      content: JSON.stringify({
        slug: product.slug,
        name: product.name,
        summary: product.summary,
        description: product.descriptionMarkdown.slice(0, 3000),
        specs: product.specs,
        faq: product.faq,
        variants: product.variants.map((variant) => ({
          name: variant.name,
          price: formatRupiah(variant.price),
          stock: variant.stockQty,
        })),
      }),
    }
  }
  if (name === 'handoff_to_human') {
    return { content: 'Handed off. An admin will continue this conversation.', handoff: true }
  }
  return { content: `Unknown tool ${name}.` }
}

function toHistory(history: Message[]): BetaMessageParam[] {
  const turns: BetaMessageParam[] = []
  for (const message of history.slice(-HISTORY_LIMIT)) {
    if (message.sender === 'system') continue
    const role = message.sender === 'customer' ? 'user' : 'assistant'
    const text = message.sender === 'agent' ? `[Admin] ${message.body}` : message.body
    const last = turns.at(-1)
    if (last && last.role === role && typeof last.content === 'string') {
      last.content = `${last.content}\n\n${text}`
    } else {
      turns.push({ role, content: text })
    }
  }
  while (turns[0]?.role === 'assistant') turns.shift()
  return turns
}

const textOf = (content: BetaContentBlock[]) =>
  content
    .flatMap((block) => (block.type === 'text' ? [block.text] : []))
    .join('\n')
    .trim()

const FALLBACK_REPLY: BotReply = {
  text: 'Maaf, aku lagi gangguan sebentar. Admin akan membalas pesanmu di sini, ya.',
  handoff: true,
}
const REFUSAL_REPLY: BotReply = {
  text: 'Maaf, aku belum bisa bantu soal itu. Admin akan membalas di sini, ya.',
  handoff: true,
}

type ChatMessages = ReturnType<typeof toHistory>

function createMessage(system: string, messages: ChatMessages) {
  return anthropic().beta.messages.create({
    model: env.CHATBOT_MODEL ?? DEFAULT_MODEL,
    max_tokens: 16000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    thinking: { type: 'adaptive' },
    output_config: { effort: 'low' },
    system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }],
    tools: TOOLS,
    messages,
  })
}

type ChatResponse = Awaited<ReturnType<typeof createMessage>>

async function runTools(content: ChatResponse['content']) {
  let handoff = false
  const results: BetaToolResultBlockParam[] = []
  for (const block of content) {
    if (block.type !== 'tool_use') continue
    const result = await runTool(block.name, block.input)
    if (result.handoff) handoff = true
    results.push({ type: 'tool_result', tool_use_id: block.id, content: result.content })
  }
  return { results, handoff }
}

async function converse(system: string, messages: ChatMessages): Promise<BotReply | null> {
  let handoff = false
  for (let round = 0; round <= MAX_TOOL_ROUNDS; round++) {
    const response = await createMessage(system, messages)
    if (response.stop_reason === 'refusal') return REFUSAL_REPLY
    messages.push({ role: 'assistant', content: response.content })
    if (response.stop_reason === 'pause_turn') continue
    if (response.stop_reason !== 'tool_use') {
      const text = textOf(response.content)
      return text ? { text: text.slice(0, 4000), handoff } : null
    }
    const tools = await runTools(response.content)
    handoff ||= tools.handoff
    messages.push({ role: 'user', content: tools.results })
  }
  logger.warn({ event: 'chatbot.tool_rounds_exhausted' }, 'chatbot exceeded tool rounds')
  return FALLBACK_REPLY
}

export async function generateReply(history: Message[]): Promise<BotReply | null> {
  if (!isChatbotConfigured()) return null
  const settings = await getPublicSettings()
  const messages = toHistory(history)
  if (messages.at(-1)?.role !== 'user') return null
  try {
    return await converse(systemPrompt(settings.storeName, settings.chatbotInstructions), messages)
  } catch (error) {
    const status = error instanceof Anthropic.APIError ? error.status : undefined
    logger.error({ event: 'chatbot.failed', status, err: error }, 'chatbot request failed')
    return FALLBACK_REPLY
  }
}
