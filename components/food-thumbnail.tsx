'use client'

import { Apple, Carrot, Leaf, Package, Wheat, type LucideIcon } from 'lucide-react'

const categoryIcons: Record<string, LucideIcon> = {
  grains: Wheat,
  proteins: Leaf,
  veggies: Carrot,
  other: Package,
}

export function FoodThumbnail({
  imageUrl,
  category = 'other',
  name,
  className = '',
}: {
  imageUrl?: string | null
  category?: string | null
  name: string
  className?: string
}) {
  const Icon = categoryIcons[category?.toLowerCase() ?? 'other'] ?? (category?.toLowerCase() === 'other' ? Apple : Package)

  return (
    <span className={`food-thumbnail ${className}`} aria-label={name}>
      {imageUrl ? (
        // The backend already serves a public object-storage URL.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={imageUrl} alt="" />
      ) : (
        <Icon size={20} strokeWidth={2} aria-hidden="true" />
      )}
    </span>
  )
}
