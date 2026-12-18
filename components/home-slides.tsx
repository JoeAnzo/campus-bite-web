'use client'

import { useCallback, useEffect, useRef, useState, type UIEvent } from 'react'
import Image from 'next/image'

const AUTOPLAY_INTERVAL_MS = 4500

const slides = [
  '/home-slides/pexels-gizem-gokce-1072613075-38343257.jpg',
  '/home-slides/pexels-lucasandrade-19781592.jpg',
  '/home-slides/pexels-saizstudio-17952746.jpg',
  '/home-slides/pexels-shalom-dare-342799635-14079234.jpg',
]

export function HomeSlides() {
  const trackRef = useRef<HTMLDivElement>(null)
  const [activeIndex, setActiveIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)

  function handleScroll(event: UIEvent<HTMLDivElement>) {
    const { scrollLeft, clientWidth } = event.currentTarget
    setActiveIndex(Math.round(scrollLeft / clientWidth))
  }

  const goToSlide = useCallback((index: number) => {
    const track = trackRef.current
    if (!track) return
    track.scrollTo({ left: index * track.clientWidth, behavior: 'smooth' })
  }, [])

  useEffect(() => {
    if (isPaused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setTimeout(() => {
      goToSlide((activeIndex + 1) % slides.length)
    }, AUTOPLAY_INTERVAL_MS)
    return () => window.clearTimeout(timer)
  }, [activeIndex, isPaused, goToSlide])

  return (
    <section
      className="home-slides"
      aria-roledescription="carousel"
      aria-label="Meal inspiration"
      onPointerEnter={() => setIsPaused(true)}
      onPointerLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
    >
      <div className="home-slides-track" ref={trackRef} onScroll={handleScroll}>
        {slides.map((image, index) => (
          <div
            className="home-slide"
            key={image}
            role="group"
            aria-roledescription="slide"
            aria-label={`${index + 1} of ${slides.length}`}
          >
            <Image
              src={image}
              alt="Meal inspiration"
              fill
              sizes="(min-width: 720px) 912px, calc(100vw - 36px)"
            />
          </div>
        ))}
      </div>
    </section>
  )
}