const stroke = { fill: 'none', stroke: 'currentColor', 'stroke-width': 1, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } as const

export function Sparkle({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2.5c.7 5 4.4 8.8 9.5 9.5-5.1.7-8.8 4.5-9.5 9.5-.7-5-4.4-8.8-9.5-9.5 5.1-.7 8.8-4.5 9.5-9.5z" {...stroke} />
    </svg>
  )
}

export function Burst({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 3l1.2 6.3 5.6-3.4-3.2 5.4 6 1.9-6.3 1.1 2.6 6.1-5-4.3-1.6 6.2-1.3-6.4-5.7 3.2 3.4-5.4-6-2.1 6.4-.8-2.5-6.1 5 4.2z" {...stroke} />
    </svg>
  )
}

export function Bow({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 20" aria-hidden="true">
      <path d="M14 9c-3-4-9-7-10.5-4.5S6 13 14 10.5M14 9c3-4 9-7 10.5-4.5S22 13 14 10.5M13 10.5l-3 7.5M15 10.5l3.2 7.3" {...stroke} />
      <circle cx="14" cy="9.8" r="1.4" {...stroke} />
    </svg>
  )
}

export function Moon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M15.5 3.5a8.5 8.5 0 1 0 5 13.6A7 7 0 0 1 15.5 3.5z" {...stroke} />
    </svg>
  )
}

export function DoodleRow() {
  return (
    <div class="doodles" aria-hidden="true">
      <Sparkle size={10} />
      <Moon size={12} />
      <Bow />
      <Burst size={12} />
      <Sparkle size={10} />
    </div>
  )
}
