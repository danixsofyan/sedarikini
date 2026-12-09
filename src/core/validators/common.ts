import { z } from 'zod'

export const uuid = z.uuid({ message: 'ID tidak valid.' })

export const slug = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug hanya huruf kecil, angka, dan tanda hubung.')

export const nullableText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => value || null)
    .nullable()

export const faqItem = z.object({
  question: z.string().trim().min(3).max(200),
  answer: z.string().trim().min(3).max(1500),
})

export function parseFaqLines(raw: string) {
  return raw
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => {
      const [question = '', ...answer] = block.split('\n')
      return {
        question: question.replace(/^T:\s*/i, ''),
        answer: answer.join(' ').replace(/^J:\s*/i, ''),
      }
    })
}

export function formatFaqLines(items: { question: string; answer: string }[]) {
  return items.map((item) => `T: ${item.question}\nJ: ${item.answer}`).join('\n\n')
}
