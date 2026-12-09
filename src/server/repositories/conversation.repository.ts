import 'server-only'
import { and, asc, desc, eq, sql } from 'drizzle-orm'
import { conversations, messages, type Conversation } from '@/core/schema'
import { db } from '@/lib/db'

type Sender = (typeof messages.$inferInsert)['sender']
type Status = Conversation['status']

export const conversationRepository = {
  findById(id: string) {
    return db.query.conversations.findFirst({ where: (t, { eq }) => eq(t.id, id) })
  },

  findWebByVisitor(visitorId: string) {
    return db.query.conversations.findFirst({
      where: (t, { and, eq }) => and(eq(t.channel, 'web'), eq(t.visitorId, visitorId)),
      orderBy: (t, { desc }) => desc(t.lastMessageAt),
    })
  },

  async createWeb(visitorId: string, isBotActive: boolean) {
    const [row] = await db
      .insert(conversations)
      .values({ channel: 'web', visitorId, isBotActive })
      .returning()
    return row!
  },

  messages(conversationId: string, limit = 100) {
    return db
      .select()
      .from(messages)
      .where(eq(messages.conversationId, conversationId))
      .orderBy(asc(messages.createdAt))
      .limit(limit)
  },

  messagesSince(conversationId: string, since: Date) {
    return db
      .select()
      .from(messages)
      .where(
        and(eq(messages.conversationId, conversationId), sql`${messages.createdAt} > ${since}`)
      )
      .orderBy(asc(messages.createdAt))
  },

  async addMessage(input: {
    conversationId: string
    sender: Sender
    body: string
    authorId?: string | null
  }) {
    return db.transaction(async (tx) => {
      const [message] = await tx.insert(messages).values(input).returning()
      await tx
        .update(conversations)
        .set({
          lastMessageAt: sql`now()`,
          unreadCount:
            input.sender === 'customer'
              ? sql`${conversations.unreadCount} + 1`
              : conversations.unreadCount,
          status:
            input.sender === 'customer'
              ? sql`case when ${conversations.status} = 'closed'
            then 'open' else ${conversations.status} end`
              : conversations.status,
        })
        .where(eq(conversations.id, input.conversationId))
      return message!
    })
  },

  update(
    id: string,
    values: Partial<Pick<Conversation, 'status' | 'isBotActive' | 'assignedTo' | 'unreadCount'>>
  ) {
    return db.update(conversations).set(values).where(eq(conversations.id, id))
  },

  inbox(status: Status | 'all', limit = 100) {
    return db
      .select({
        id: conversations.id,
        channel: conversations.channel,
        customerName: conversations.customerName,
        visitorId: conversations.visitorId,
        status: conversations.status,
        isBotActive: conversations.isBotActive,
        unreadCount: conversations.unreadCount,
        lastMessageAt: conversations.lastMessageAt,
        preview: sql<string | null>`(select m.body from store.messages m
          where m.conversation_id = conversations.id order by m.created_at desc limit 1)`,
      })
      .from(conversations)
      .where(status === 'all' ? undefined : eq(conversations.status, status))
      .orderBy(desc(conversations.lastMessageAt))
      .limit(limit)
  },

  async unreadTotal() {
    const [row] = await db
      .select({
        total: sql<number>`coalesce(sum(${conversations.unreadCount}), 0)`.mapWith(Number),
      })
      .from(conversations)
      .where(eq(conversations.status, 'open'))
    return row?.total ?? 0
  },
}
