import { cn } from '@/lib/utils'

type OrnamentProps = { className?: string }

// Each arc ends in an open chevron drawn in the same stroke, so nothing overlaps
// when the ornament is faded with opacity.
const LOOP_ARCS = [
  'M56.3 14.5A36 36 0 0 1 85.9 53.1M92.9 46.1L85.9 53.1L80.1 44.9',
  'M77.6 73.1A36 36 0 0 1 29.4 79.5M31.9 89.1L29.4 79.5L39.3 78.6',
  'M16.2 62.3A36 36 0 0 1 34.8 17.4M25.1 14.8L34.8 17.4L30.6 26.4',
]

export function ReuseLoop({ className }: OrnamentProps) {
  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden
      className={cn('pointer-events-none motion-safe:animate-spin-slow', className)}
    >
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {LOOP_ARCS.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
    </svg>
  )
}

export function CoinStack({ className }: OrnamentProps) {
  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden
      className={cn('pointer-events-none origin-bottom motion-safe:animate-sway', className)}
    >
      <g fill="none" stroke="currentColor" strokeWidth="5" strokeLinejoin="round">
        <ellipse cx="50" cy="28" rx="30" ry="10" />
        <path d="M20 28v14a30 10 0 0 0 60 0V28M20 42v14a30 10 0 0 0 60 0V42M20 56v14a30 10 0 0 0 60 0V56" />
      </g>
    </svg>
  )
}

export function DotRing({ className }: OrnamentProps) {
  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden
      className={cn('pointer-events-none motion-safe:animate-spin-slow', className)}
    >
      <circle
        cx="50"
        cy="50"
        r="40"
        fill="none"
        stroke="currentColor"
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray="0.1 12"
      />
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
