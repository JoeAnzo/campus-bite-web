'use client'

import type { ReactNode } from 'react'
import { AuthSlides } from './auth-slides'
import { BrandMark } from './brand-mark'

type AuthScreenFrameProps = {
  title: string
  subtitle: string
  children: ReactNode
}

export function AuthScreenFrame({ title, subtitle, children }: AuthScreenFrameProps) {
  return (
    <main className="auth-screen" aria-labelledby="auth-screen-title">
      <div className="auth-screen-content">
        <AuthSlides />

        <div className="auth-screen-details">
          <div className="auth-screen-brand">
            <span className="brand-mark-frame">
              <BrandMark className="brand-mark-image" />
            </span>
            <span className="auth-screen-wordmark">Campus<span>Bite</span></span>
          </div>

          <header className="auth-screen-intro">
            <h1 id="auth-screen-title">{title}</h1>
            <p className="auth-screen-subtitle">{subtitle}</p>
          </header>

          {children}
        </div>
      </div>
    </main>
  )
}
