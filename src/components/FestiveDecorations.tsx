import { cn } from '@/lib/utils'

/**
 * Handcrafted Scandinavian string-light & holly garland sitting gently along the top of the page.
 */
export function FairyGarland({ className }: { className?: string }) {
  const bulbs = [
    { x: 65, y: 26, color: '#D99B26', glow: '#F7D774', delay: '0s' },
    { x: 165, y: 38, color: '#B83227', glow: '#F29A92', delay: '0.6s' },
    { x: 270, y: 26, color: '#1F4E3D', glow: '#75B89E', delay: '1.2s' },
    { x: 375, y: 24, color: '#D99B26', glow: '#F7D774', delay: '0.3s' },
    { x: 485, y: 38, color: '#B83227', glow: '#F29A92', delay: '0.9s' },
    { x: 595, y: 25, color: '#D99B26', glow: '#F7D774', delay: '1.5s' },
    { x: 705, y: 24, color: '#1F4E3D', glow: '#75B89E', delay: '0.4s' },
    { x: 815, y: 38, color: '#B83227', glow: '#F29A92', delay: '1.1s' },
    { x: 925, y: 25, color: '#D99B26', glow: '#F7D774', delay: '0.7s' },
    { x: 1035, y: 24, color: '#1F4E3D', glow: '#75B89E', delay: '1.4s' },
    { x: 1135, y: 36, color: '#B83227', glow: '#F29A92', delay: '0.2s' },
  ]

  return (
    <div
      aria-hidden="true"
      className={cn('pointer-events-none w-full overflow-hidden select-none', className)}
    >
      <svg
        viewBox="0 0 1200 54"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="mx-auto h-10 w-full max-w-6xl sm:h-12"
        preserveAspectRatio="xMidYMin slice"
      >
        {/* Draped pine garland wire */}
        <path
          d="M0 10 Q165 48 330 14 T660 14 T990 14 Q1095 44 1200 10"
          stroke="#1F4E3D"
          strokeWidth="2.2"
          strokeLinecap="round"
          opacity="0.72"
        />
        {/* Tiny pine needle accents along the wire */}
        {[120, 220, 440, 540, 760, 865, 1080].map((x) => (
          <g key={x} transform={`translate(${x}, 27)`} opacity="0.65">
            <path d="M-8 2 L0 -5 L8 2" stroke="#1F4E3D" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="0" cy="2" r="2.2" fill="#B83227" />
          </g>
        ))}

        {/* Warm twinkling bulbs */}
        {bulbs.map((b) => (
          <g key={b.x} transform={`translate(${b.x}, ${b.y})`}>
            <rect x="-2.2" y="-5" width="4.4" height="4.5" rx="1" fill="#3B4740" />
            <circle
              cx="0"
              cy="4"
              r="8.5"
              fill={b.glow}
              className="festive-twinkle"
              style={{ animationDelay: b.delay }}
            />
            <ellipse
              cx="0"
              cy="4.2"
              rx="4.2"
              ry="5.2"
              fill={b.color}
            />
            <circle cx="-1.3" cy="2.5" r="1.1" fill="#FFFFFF" opacity="0.75" />
          </g>
        ))}
      </svg>
    </div>
  )
}

/**
 * Tiny holly leaves + crimson berries accent for cards and wax-seal envelopes.
 */
export function HollyAccent({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 44 26"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('h-6 w-10 shrink-0', className)}
      aria-hidden="true"
    >
      {/* Left holly leaf */}
      <path
        d="M21 15C16 9 9 8 3 11C6 14 6 17 4 20C10 21 16 19 21 15Z"
        fill="#1F4E3D"
      />
      <path d="M7 14.5L18 14.8" stroke="#85B8A3" strokeWidth="0.9" strokeLinecap="round" />
      {/* Right holly leaf */}
      <path
        d="M23 15C28 9 35 8 41 11C38 14 38 17 40 20C34 21 28 19 23 15Z"
        fill="#27604B"
      />
      <path d="M37 14.5L26 14.8" stroke="#85B8A3" strokeWidth="0.9" strokeLinecap="round" />
      {/* Three crimson berries */}
      <circle cx="22" cy="11.5" r="3.4" fill="#B83227" />
      <circle cx="18.6" cy="16.2" r="3.1" fill="#C93B2F" />
      <circle cx="25.4" cy="16.2" r="3.1" fill="#A0271E" />
      <circle cx="21" cy="10.4" r="0.9" fill="#FFFFFF" opacity="0.7" />
      <circle cx="17.8" cy="15.2" r="0.8" fill="#FFFFFF" opacity="0.65" />
    </svg>
  )
}

/**
 * Cozy editorial Nordic holiday postage vignette with snowy pines, cute gifts, and twinkling stars.
 */
export function HolidayVignette({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-2xl border border-line bg-[#193B2E] p-4 text-white shadow-xs',
        className
      )}
    >
      {/* Subtle postage stamp inner border */}
      <div className="pointer-events-none absolute inset-1.5 rounded-xl border border-dashed border-white/18" />

      <svg
        viewBox="0 0 360 116"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative z-10 w-full h-auto"
        role="img"
        aria-label="Cozy winter forest with wrapped Secret Santa gifts under starry snow"
      >
        {/* Warm crescent moon & stars */}
        <path
          d="M312 20C305 22 302 30 306 36C309 41 316 42 321 39C314 38 310 31 312 20Z"
          fill="#F5D37E"
        />
        <circle cx="52" cy="22" r="1.8" fill="#F5D37E" className="festive-twinkle" />
        <circle cx="136" cy="16" r="1.5" fill="#FFFFFF" className="festive-twinkle" style={{ animationDelay: '0.7s' }} />
        <circle cx="218" cy="24" r="2" fill="#F5D37E" className="festive-twinkle" style={{ animationDelay: '1.2s' }} />
        <circle cx="272" cy="18" r="1.4" fill="#FFFFFF" className="festive-twinkle" style={{ animationDelay: '0.4s' }} />
        <circle cx="88" cy="36" r="1.2" fill="#FFFFFF" opacity="0.7" />
        <circle cx="174" cy="38" r="1.3" fill="#F5D37E" opacity="0.75" />

        {/* Soft snowy hills */}
        <path
          d="M0 96 Q90 76 190 92 T360 88 L360 116 L0 116 Z"
          fill="#EFE8DC"
        />
        <path
          d="M0 103 Q130 88 250 100 T360 95 L360 116 L0 116 Z"
          fill="#FAF7F2"
        />

        {/* Pine tree left */}
        <g transform="translate(46, 36)">
          <rect x="13" y="45" width="6" height="12" rx="1" fill="#6F4C35" />
          <polygon points="16,0 2,24 30,24" fill="#2A654E" />
          <polygon points="16,13 -2,38 34,38" fill="#245944" />
          <polygon points="16,25 -5,50 37,50" fill="#1D4B39" />
          {/* Snow cap */}
          <polygon points="16,0 10,11 22,11" fill="#FAF7F2" />
          {/* Tiny ornaments */}
          <circle cx="12" cy="28" r="2.2" fill="#D99B26" />
          <circle cx="22" cy="34" r="2.2" fill="#C93B2F" />
          <circle cx="14" cy="43" r="2.2" fill="#F5D37E" />
        </g>

        {/* Cute Cozy Cabin / Santa Cottage center-left */}
        <g transform="translate(106, 48)">
          <rect x="6" y="16" width="44" height="28" rx="2" fill="#FAF4E8" />
          {/* Chimney + tiny smoke */}
          <rect x="38" y="4" width="7" height="14" fill="#9E3127" />
          <circle cx="42" cy="-2" r="2.6" fill="#FFFFFF" opacity="0.55" className="festive-float" />
          <circle cx="46" cy="-8" r="3.4" fill="#FFFFFF" opacity="0.35" className="festive-float" />
          {/* Crimson pitched roof with snow trim */}
          <polygon points="28,0 0,19 56,19" fill="#B83227" />
          <path d="M2 18 L28 1 L54 18" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          {/* Warm glowing window */}
          <rect x="13" y="23" width="12" height="11" rx="1.5" fill="#F5C95D" />
          <path d="M19 23 V34 M13 28.5 H25" stroke="#9E7328" strokeWidth="1" />
          {/* Cozy door + tiny wreath */}
          <rect x="31" y="25" width="11" height="19" rx="1.5" fill="#7D4A30" />
          <circle cx="36.5" cy="31" r="2.8" stroke="#1F4E3D" strokeWidth="1.6" fill="none" />
          <circle cx="36.5" cy="28.5" r="0.9" fill="#B83227" />
        </g>

        {/* Pine tree center-right */}
        <g transform="translate(184, 30)">
          <rect x="15" y="50" width="6" height="13" rx="1" fill="#6F4C35" />
          <polygon points="18,0 3,26 33,26" fill="#2D6E55" />
          <polygon points="18,15 -1,41 37,41" fill="#255C47" />
          <polygon points="18,29 -5,55 41,55" fill="#1D4B39" />
          <polygon points="18,0 11,12 25,12" fill="#FAF7F2" />
          {/* Golden star topper */}
          <circle cx="18" cy="-2" r="3.4" fill="#F5D37E" className="festive-twinkle" />
          <circle cx="13" cy="24" r="2.1" fill="#C93B2F" />
          <circle cx="24" cy="36" r="2.1" fill="#F5D37E" />
          <circle cx="12" cy="46" r="2.1" fill="#C93B2F" />
        </g>

        {/* Cute Stack of Wrapped Secret Santa Gifts right */}
        <g transform="translate(248, 59)">
          {/* Large cream gift with crimson ribbon */}
          <rect x="0" y="12" width="32" height="26" rx="3" fill="#FFFDF8" stroke="#E5DDD0" strokeWidth="1" />
          <rect x="13.5" y="12" width="5" height="26" fill="#B83227" />
          <rect x="0" y="22.5" width="32" height="5" fill="#B83227" />
          <path d="M16 12 C16 7 10 6 8 9 C7 11 11 12 16 12Z" fill="#D99B26" />
          <path d="M16 12 C16 7 22 6 24 9 C25 11 21 12 16 12Z" fill="#D99B26" />

          {/* Crimson gift with gold ribbon */}
          <rect x="37" y="17" width="24" height="21" rx="3" fill="#B83227" />
          <rect x="47" y="17" width="4" height="21" fill="#F5D37E" />
          <rect x="37" y="25.5" width="24" height="4" fill="#F5D37E" />
          <circle cx="49" cy="16" r="2.5" fill="#F5D37E" />

          {/* Tiny pine-green gift stacked on top */}
          <rect x="6" y="0" width="18" height="12" rx="2" fill="#2A654E" />
          <rect x="13.5" y="0" width="3" height="12" fill="#F5D37E" />
          <circle cx="15" cy="-1" r="2" fill="#C93B2F" />
        </g>
      </svg>
    </div>
  )
}

/**
 * Quiet editorial festive section divider with pine sprigs & brass star.
 */
export function PineDivider({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center justify-center gap-3 py-1', className)} aria-hidden="true">
      <span className="h-px w-12 bg-line-strong" />
      <HollyAccent className="h-5 w-8" />
      <span className="h-px w-12 bg-line-strong" />
    </div>
  )
}
