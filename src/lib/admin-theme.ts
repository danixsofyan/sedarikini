import type { StoreSettings } from '@/core/validators/settings'

type AdminColors = Pick<StoreSettings, 'adminPrimary' | 'adminAccent'>

/**
 * CSS variables for the admin panel from the saved brand colours. The colours are validated as
 * #rrggbb by settingsSchema, so they are safe to put in a style element. Dark surfaces are tinted
 * with the brand colour the way the Pebisnice dashboard tints them with its orange.
 */
export function adminThemeCss({ adminPrimary: primary, adminAccent: accent }: AdminColors) {
  const tint = (percent: number, base: string) =>
    `color-mix(in srgb, ${primary} ${percent}%, ${base})`
  return `:root{--primary:${primary};--primary-foreground:#ffffff;--ring:${primary}80;--sidebar-primary:${primary};--sidebar-primary-foreground:#ffffff;--sidebar-ring:${primary}80;--chart-1:${primary};--chart-2:${accent}}
.dark{--background:${tint(25, 'oklch(0.13 0 0)')};--card:${tint(45, 'oklch(0.17 0 0)')};--popover:${tint(45, 'oklch(0.17 0 0)')};--primary:${accent};--primary-foreground:${primary};--secondary:${tint(55, 'oklch(0.2 0 0)')};--muted:${tint(55, 'oklch(0.2 0 0)')};--accent:${tint(70, 'oklch(0.24 0 0)')};--ring:${accent}80;--sidebar:${tint(25, 'oklch(0.13 0 0)')};--sidebar-primary:${accent};--sidebar-primary-foreground:${primary};--sidebar-accent:${tint(45, 'oklch(0.17 0 0)')};--sidebar-ring:${accent}80;--chart-1:${accent};--chart-2:${primary}}`
}
