import { getTranslations } from 'next-intl/server'
import { ActionForm } from '@/components/admin/action-form'
import { USER_ROLES } from '@/core/schema/core'
import { formatDateTime } from '@/lib/format'
import { requireUser } from '@/server/auth/session'
import { listUsers } from '@/server/services/user.service'
import { createUserAction, updateUserAction } from '../../settings-actions'

type User = Awaited<ReturnType<typeof listUsers>>[number]

function RoleOptions({ label }: { label: (role: User['role']) => string }) {
  return USER_ROLES.map((role) => (
    <option key={role} value={role}>
      {label(role)}
    </option>
  ))
}

async function UpdateUserForm({ user }: { user: User }) {
  const t = await getTranslations('users')
  const tc = await getTranslations('common')
  return (
    <ActionForm
      action={updateUserAction}
      submitLabel={t('update')}
      className="mt-3 flex flex-wrap items-end gap-3"
    >
      <input type="hidden" name="id" value={user.id} />
      <select name="role" defaultValue={user.role} className="input w-auto" aria-label={t('role')}>
        <RoleOptions label={(role) => t(`roleOption.${role}`)} />
      </select>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="isActive" defaultChecked={user.isActive} />
        {tc('active')}
      </label>
    </ActionForm>
  )
}

async function UserCard({ user, isSelf }: { user: User; isSelf: boolean }) {
  const t = await getTranslations('users')
  return (
    <li className="rounded-xl border border-border bg-card p-5 shadow-sm">
      <p className="font-semibold">
        {user.name} <span className="text-sm font-normal text-muted-foreground">{user.email}</span>
      </p>
      <p className="text-xs text-muted-foreground">
        {user.lastLoginAt
          ? t('lastLogin', { date: formatDateTime(user.lastLoginAt) })
          : t('neverLoggedIn')}
      </p>
      {!isSelf && <UpdateUserForm user={user} />}
    </li>
  )
}

async function CreateUserSection() {
  const t = await getTranslations('users')
  const tc = await getTranslations('common')
  return (
    <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
      <h2 className="font-semibold">{t('add')}</h2>
      <ActionForm action={createUserAction} submitLabel={t('create')} className="mt-3 space-y-3">
        <label className="label">
          {t('name')}
          <input name="name" required className="input" />
        </label>
        <label className="label">
          {tc('email')}
          <input name="email" type="email" required className="input" />
        </label>
        <label className="label">
          {t('role')}
          <select name="role" defaultValue="agent" className="input">
            <RoleOptions label={(role) => t(`roleOption.${role}`)} />
          </select>
        </label>
        <label className="label">
          {t('initialPassword')}
          <input
            name="password"
            type="password"
            minLength={12}
            autoComplete="new-password"
            required
            className="input"
          />
        </label>
      </ActionForm>
    </section>
  )
}

export default async function UsersPage() {
  const actor = await requireUser('users:manage')
  const t = await getTranslations('users')
  const users = await listUsers()
  return (
    <div className="max-w-3xl space-y-8">
      <h1 className="text-2xl font-bold tracking-tight">{t('title')}</h1>
      <ul className="space-y-3">
        {users.map((user) => (
          <UserCard key={user.id} user={user} isSelf={user.id === actor.id} />
        ))}
      </ul>
      <CreateUserSection />
    </div>
  )
}
