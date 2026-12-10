import { cn } from '@/lib/utils'

type OrnamentProps = { className?: string }

export function ReuseLoop({ className }: OrnamentProps) {
  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden
      className={cn('pointer-events-none motion-safe:animate-spin-slow', className)}
    >
      <g fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round">
        <path d="M50 14a36 36 0 0 1 34 24" />
        <path d="M86 58a36 36 0 0 1-30 27" />
        <path d="M38 84A36 36 0 0 1 15 44" />
      </g>
      <g fill="currentColor">
        <path d="M78 30l12 9-14 4z" />
        <path d="M62 92l-14-4 11-9z" />
        <path d="M8 50l6-14 7 13z" />
      </g>
    </svg>
  )
}

export function Leaf({ className }: OrnamentProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden
      className={cn('pointer-events-none origin-bottom motion-safe:animate-sway', className)}
    >
      <path fill="currentColor" d="M32 62C12 46 10 22 32 2c22 20 20 44 0 60z" />
      <path
        fill="none"
        stroke="var(--color-brand)"
        strokeOpacity=".35"
        strokeWidth="2"
        d="M32 60V10"
      />
    </svg>
  )
}

export function Sparkle({ className }: OrnamentProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      className={cn('pointer-events-none motion-safe:animate-twinkle', className)}
    >
      <path fill="currentColor" d="M12 0l2.6 9.4L24 12l-9.4 2.6L12 24l-2.6-9.4L0 12l9.4-2.6z" />
    </svg>
  )
}
