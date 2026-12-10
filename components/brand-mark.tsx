import Image from 'next/image'

type BrandMarkProps = {
  className?: string
}

export function BrandMark({ className = 'brand-mark' }: BrandMarkProps) {
  return (
    <Image
      src="/campus-bite-logo.jpeg"
      alt="campus bite logo"
      width={736}
      height={736}
      className={className}
      priority
    />
  )
}
