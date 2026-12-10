import { getTranslations } from 'next-intl/server'
import { ActionForm } from '@/components/admin/action-form'
import type { ActionState } from '@/app/admin/action-state'

export async function ImageUploadForm({
  action,
  idName,
  idValue,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>
  idName: string
  idValue: string
}) {
  const t = await getTranslations('products')
  return (
    <ActionForm action={action} submitLabel={t('uploadImage')} className="mt-4 space-y-3">
      <input type="hidden" name={idName} value={idValue} />
      <label className="label">
        {t('file')}
        <input
          name="file"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          required
          className="input"
        />
      </label>
      <label className="label">
        {t('alt')}
        <input name="alt" maxLength={200} className="input" />
      </label>
    </ActionForm>
  )
}
