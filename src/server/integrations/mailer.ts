import 'server-only'
import nodemailer, { type Transporter } from 'nodemailer'
import { env } from '@/lib/env'

export type MailMessage = { to: string; subject: string; text: string; html: string }

export const isMailConfigured = () => Boolean(env.SMTP_HOST && env.MAIL_FROM)

let transport: Transporter | undefined
const transporter = () =>
  (transport ??= nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD },
  }))

export async function sendMail(message: MailMessage) {
  await transporter().sendMail({ from: env.MAIL_FROM, ...message })
}
