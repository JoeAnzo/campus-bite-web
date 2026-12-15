import type { ReactNode } from 'react'
import Link from 'next/link'
import { BrandMark } from './brand-mark'

type LegalPageLayoutProps = {
  title: string
  updated: string
  children: ReactNode
}

export function LegalPageLayout({ title, updated, children }: LegalPageLayoutProps) {
  return (
    <main className="legal-page">
      <header className="legal-header">
        <Link className="legal-brand" href="/" aria-label="Campus Bite home">
          <span className="legal-brand-mark"><BrandMark className="legal-logo" /></span>
          <span>Campus<span>Bite</span></span>
        </Link>
        <nav className="legal-nav" aria-label="Legal pages">
          <Link href="/privacy-policy">Privacy</Link>
          <Link href="/copyright">Copyright</Link>
        </nav>
      </header>

      <article className="legal-card">
        <p className="legal-eyebrow">Campus Bite · Legal</p>
        <h1>{title}</h1>
        <p className="legal-updated">Last updated: {updated}</p>
        <div className="legal-content">{children}</div>
        <Link className="legal-home-link" href="/">Back to Campus Bite</Link>
      </article>
    </main>
  )
}
