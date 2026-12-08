type BrandMarkProps = {
  className?: string
}

export function BrandMark({ className = 'brand-mark' }: BrandMarkProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 40 40" className={className} fill="none">
      <circle cx="21" cy="20" r="13.2" stroke="#1D4533" strokeWidth="4.2" />
      <circle cx="21" cy="20" r="8.1" fill="#D47551" />
      <path d="M5.5 8v8m3-8v8m-3-4h3m-1.5 4v13" stroke="#1D4533" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M35 8v21m0-21c-3 3.1-3 8.2 0 10.5" stroke="#D47551" strokeWidth="2.8" strokeLinecap="round" />
    </svg>
  )
}
