import { useCallback, useEffect, useRef, useState, type UIEvent } from 'react'
import Image from 'next/image'

const AUTOPLAY_INTERVAL_MS = 4000

const slides = [
  {
    title: "Let's get you eating well.",
    image: '/illustrations/eating-healthy-food-bro.svg',
  },
  {
    title: 'Stay healthy with your budget.',
    image: '/illustrations/healthy-lifestyle-bro.svg',
  },
  {
    title: 'Track your spending and diet.',
    image: '/illustrations/refund-bro.svg',
  },
  {
    title: "Know today's market prices.",
    image: '/illustrations/Marketplace-pana.svg',
  },
]

export function AuthSlides() {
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
    setActiveIndex(index)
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
      className="auth-slides"
      aria-roledescription="carousel"
      aria-label="Campus Bite highlights"
      onPointerEnter={() => setIsPaused(true)}
      onPointerLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
    >
      <div className="auth-slides-track" ref={trackRef} onScroll={handleScroll}>
        {slides.map((slide, index) => (
          <article
            className="auth-slide"
            key={slide.title}
            aria-roledescription="slide"
            aria-label={`${index + 1} of ${slides.length}`}
          >
            <h2 className="auth-slide-title">{slide.title}</h2>
            <div className="auth-slide-art">
              <Image src={slide.image} alt="" fill sizes="(min-width: 720px) 380px, 320px" />
            </div>
          </article>
        ))}
      </div>
      <div className="auth-slides-dots" role="group" aria-label="Choose a slide">
        {slides.map((slide, index) => (
          <button
            key={slide.title}
            className={index === activeIndex ? 'auth-slides-dot is-active' : 'auth-slides-dot'}
            type="button"
            aria-label={`Show slide ${index + 1}`}
            aria-current={index === activeIndex}
            onClick={() => goToSlide(index)}
          >
            <span aria-hidden="true" />
          </button>
        ))}
      </div>
    </section>
  )
}
