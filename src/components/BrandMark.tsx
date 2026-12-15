import { cn } from '@/lib/utils'

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('h-8 w-8 shrink-0', className)}
      aria-hidden="true"
    >
      <rect
        x="2"
        y="6"
        width="32"
        height="27"
        rx="5"
        fill="#FFFFFF"
        stroke="#1A231E"
        strokeWidth="1.75"
      />
      <rect x="15.75" y="6" width="4.5" height="27" fill="#B83227" />
      <rect x="2" y="16.75" width="32" height="4.5" fill="#B83227" />
      <path
        d="M18 6C18 3.2 14.5 1.8 12.2 3.3C10.5 4.4 11.4 6.5 14.5 6.5H18Z"
        fill="#9E7328"
      />
      <path
        d="M18 6C18 3.2 21.5 1.8 23.8 3.3C25.5 4.4 24.6 6.5 21.5 6.5H18Z"
        fill="#9E7328"
      />
      <circle cx="18" cy="19" r="3.2" fill="#9E7328" />
    </svg>
  )
}
