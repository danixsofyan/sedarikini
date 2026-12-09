import 'server-only'
import { cookies } from 'next/headers'
import { uuid } from '@/core/validators/common'

export async function visitorId(): Promise<string | null> {
  const value = (await cookies()).get('sdk_visitor')?.value
  return uuid.safeParse(value).success ? value! : null
}
