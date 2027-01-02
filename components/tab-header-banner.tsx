'use client'

export function TabHeaderBanner({
  eyebrow,
  title,
  status,
  image,
}: {
  eyebrow: string
  title: string
  status: string
  image: string
}) {
  return (
    <header
      className="tab-header-banner"
      style={{ backgroundImage: `linear-gradient(90deg, rgb(0 0 0 / 65%), rgb(0 0 0 / 30%)), url('${image}')` }}
    >
      <div>
        <p className="tab-header-eyebrow">{eyebrow}</p>
        <h2>{title}</h2>
      </div>
      <span className="tab-header-status">{status}</span>
    </header>
  )
}
