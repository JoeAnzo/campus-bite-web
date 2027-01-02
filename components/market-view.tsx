'use client'

import { useEffect, useRef, useState } from 'react'
import {
  Carrot,
  Check,
  ChevronRight,
  CircleCheck,
  Leaf,
  ListChecks,
  LoaderCircle,
  Package,
  PencilLine,
  Plus,
  Search,
  ShoppingBasket,
  ShoppingCart,
  Wheat,
  X,
  Trash2,
  type LucideIcon,
} from 'lucide-react'
import {
  createMarketPrice,
  getProfile,
  getApiErrorMessage,
  getMarketPrices,
  getPantryItems,
  createPantryItem,
  patchPantryItem,
  restockPantryItem as restockPantryItemApi,
  checkOffShoppingItem,
  patchMarketPrice,
  syncShoppingList,
  type ShoppingListItemData,
  type ShoppingListSyncItem,
  type MarketPriceData,
  type PantryItemData,
} from '@/lib/django-api'
import { FoodThumbnail } from '@/components/food-thumbnail'
import { TabHeaderBanner } from '@/components/tab-header-banner'

type FoodCategory = 'Grains' | 'Proteins' | 'Veggies' | 'Other'
type MarketSection = 'My Kitchen' | 'Market Prices' | 'Shopping List'
type PantryStatus = 'Plenty' | 'Low' | 'Out'

type MarketUnit =
  | 'kg' | 'g' | 'tonne' | 'L' | 'ml' | 'jerrycan_20l' | 'jerrycan_5l'
  | 'piece' | 'pack' | 'dozen' | 'tray' | 'crate' | 'box' | 'bunch'
  | 'cluster' | 'sack' | 'basin' | 'tin' | 'heap' | 'cup' | 'bottle' | 'roll'

type MarketFood = {
  id: string
  name: string
  quantity: number
  unit: MarketUnit
  price: number
  category: FoodCategory
  icon: LucideIcon
  imageUrl: string | null
}

const marketUnits: { value: MarketUnit; label: string }[] = [
  { value: 'kg', label: 'Kilogram (kg)' }, { value: 'g', label: 'Gram (g)' },
  { value: 'tonne', label: 'Metric tonne' }, { value: 'L', label: 'Liter (L)' },
  { value: 'ml', label: 'Milliliter (ml)' }, { value: 'jerrycan_20l', label: 'Jerrycan (20L)' },
  { value: 'jerrycan_5l', label: 'Jerrycan (5L)' }, { value: 'piece', label: 'Piece' },
  { value: 'pack', label: 'Pack' }, { value: 'dozen', label: 'Dozen' },
  { value: 'tray', label: 'Tray' }, { value: 'crate', label: 'Crate' },
  { value: 'box', label: 'Box' }, { value: 'bunch', label: 'Bunch' },
  { value: 'cluster', label: 'Cluster' }, { value: 'sack', label: 'Sack' },
  { value: 'basin', label: 'Basin' }, { value: 'tin', label: 'Tin' },
  { value: 'heap', label: 'Heap' }, { value: 'cup', label: 'Cup' },
  { value: 'bottle', label: 'Bottle' }, { value: 'roll', label: 'Roll' },
]

function getCompatibleUnitPrice(fromUnit: MarketUnit, toUnit: MarketUnit, currentUnitPrice: number) {
  const weightFactors: Partial<Record<MarketUnit, number>> = { kg: 1, g: 0.001, tonne: 1000 }
  if (weightFactors[fromUnit] && weightFactors[toUnit]) {
    return currentUnitPrice * (weightFactors[toUnit]! / weightFactors[fromUnit]!)
  }
  const volumeFactors: Partial<Record<MarketUnit, number>> = { L: 1, ml: 0.001, jerrycan_20l: 20, jerrycan_5l: 5 }
  if (volumeFactors[fromUnit] && volumeFactors[toUnit]) {
    return currentUnitPrice * (volumeFactors[toUnit]! / volumeFactors[fromUnit]!)
  }
  const countFactors: Partial<Record<MarketUnit, number>> = { piece: 1, dozen: 12, tray: 30 }
  if (countFactors[fromUnit] && countFactors[toUnit]) {
    return currentUnitPrice * (countFactors[toUnit]! / countFactors[fromUnit]!)
  }
  return currentUnitPrice
}

function toMarketFood(item: MarketPriceData): MarketFood {
  const category = item.category === 'grains'
    ? 'Grains'
    : item.category === 'proteins'
      ? 'Proteins'
      : item.category === 'veggies'
        ? 'Veggies'
        : 'Other'
  const icon = category === 'Grains' ? Wheat : category === 'Proteins' ? Leaf : category === 'Veggies' ? Carrot : Package
  return {
    id: item.id,
    name: item.item_name,
    quantity: item.quantity,
    unit: item.unit as MarketUnit,
    price: Number(item.price),
    category,
    icon,
    imageUrl: item.image_url,
  }
}

type ShoppingStatus = 'bought' | 'left'
type SyncStatus = 'synced' | 'pending' | 'deleted'

type ShoppingItem = {
  id: string
  clientId: string
  name: string
  quantity: number
  unit: string
  price: number
  foodId?: string
  marketPriceId?: string | null
  pantryId?: string
  status: ShoppingStatus
  syncStatus: SyncStatus
}

type PantryItem = {
  id: string
  marketPriceId: string | null
  name: string
  quantity: number
  unit: MarketUnit
  price: number
  status: PantryStatus
  imageUrl: string | null
  category: string
}

const sections: MarketSection[] = ['My Kitchen', 'Market Prices', 'Shopping List']
const filters = ['All', 'Grains', 'Proteins', 'Veggies'] as const
const pantryStatuses: PantryStatus[] = ['Plenty', 'Low', 'Out']

function fromServerPantryItem(item: PantryItemData): PantryItem {
  return {
    id: item.id,
    marketPriceId: item.market_price,
    name: item.display_name,
    quantity: Number(item.quantity),
    unit: item.unit as MarketUnit,
    price: Number(item.price),
    status: item.status === 'plenty' ? 'Plenty' : item.status === 'low' ? 'Low' : 'Out',
    imageUrl: item.image_url,
    category: item.category,
  }
}

const initialShoppingItems: ShoppingItem[] = []

function fromServerShoppingItem(item: ShoppingListItemData): ShoppingItem {
  return {
    id: item.client_id,
    clientId: item.client_id,
    name: item.item_name,
    quantity: item.quantity,
    unit: item.unit,
    price: item.estimated_price,
    marketPriceId: item.market_price,
    status: item.is_bought ? 'bought' : 'left',
    syncStatus: 'synced',
  }
}

function toSyncItem(item: ShoppingItem): ShoppingListSyncItem {
  return {
    client_id: item.clientId,
    item_name: item.name,
    quantity: item.quantity,
    unit: item.unit,
    estimated_price: item.price,
    is_bought: item.status === 'bought',
    market_price: item.marketPriceId,
  }
}

function getShoppingStorageKey(userId: number) {
  return `campus_bite_shopping_${userId}`
}

function readLocalShoppingItems(userId: number): ShoppingItem[] {
  try {
    const stored = window.localStorage.getItem(getShoppingStorageKey(userId))
    if (!stored) return []
    const items = JSON.parse(stored) as ShoppingItem[]
    return Array.isArray(items) ? items.filter((item) => item && typeof item.clientId === 'string') : []
  } catch {
    return []
  }
}

function getShoppingItemPrice(item: ShoppingItem, foods: MarketFood[]) {
  const normalizedName = item.name.toLowerCase().replace(/[^a-z0-9]/g, '')
  const food = foods.find((candidate) =>
    candidate.id === item.foodId ||
    candidate.name.toLowerCase().replace(/[^a-z0-9]/g, '') === normalizedName,
  )
  return food?.price ?? item.price
}

function formatUGX(price: number) {
  return `${price.toLocaleString('en-US')} UGX`
}

function KitchenMarketHeader() {
  return (
    <header className="market-header">
      <div className="market-header-icon"><ShoppingBasket size={19} strokeWidth={1.9} /></div>
      <h1>Kitchen &amp; Market</h1>
    </header>
  )
}

function SectionSwitcher({ active, onChange }: { active: MarketSection; onChange: (section: MarketSection) => void }) {
  return (
    <div className="market-segmented" role="tablist" aria-label="Kitchen and market sections">
      {sections.map((section) => (
        <button
          key={section}
          type="button"
          role="tab"
          aria-selected={active === section}
          className={`market-segment${active === section ? ' active' : ''}`}
          onClick={() => onChange(section)}
        >
          {section}
        </button>
      ))}
    </div>
  )
}

function MarketFoodCard({
  food,
  editing,
  editPrice,
  onEdit,
  onCancel,
  onPriceChange,
  onSave,
}: {
  food: MarketFood
  editing: boolean
  editPrice: string
  onEdit: () => void
  onCancel: () => void
  onPriceChange: (value: string) => void
  onSave: (event: React.FormEvent<HTMLFormElement>) => void
}) {
  const foodAmount = `${food.quantity} ${food.unit}`
  const priceLabel = `Edit price for ${food.name}, ${foodAmount}`

  return (
    <article className="market-food-card">
      <FoodThumbnail imageUrl={food.imageUrl} category={food.category} name={food.name} />
      <div className="market-food-copy">
        <h3>{food.name}<span> • {foodAmount}</span></h3>
        <p>{food.category} <span aria-hidden="true">·</span> local price</p>
      </div>
      {editing ? (
        <form className="market-price-editor" onSubmit={onSave} aria-label={`Update ${food.name} price`}>
          <label className="sr-only" htmlFor={`price-${food.id}`}>Price in UGX for {food.name}</label>
          <input
            id={`price-${food.id}`}
            autoFocus
            type="number"
            min="1"
            step="1"
            inputMode="numeric"
            value={editPrice}
            onChange={(event) => onPriceChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && (event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault()
            }}
          />
          <button type="submit" aria-label={`Save price for ${food.name}`} disabled={!Number.isSafeInteger(Number(editPrice)) || Number(editPrice) < 1}>
            <Check size={15} />
          </button>
          <button type="button" className="price-cancel" onClick={onCancel} aria-label={`Cancel price edit for ${food.name}`}>
            <X size={14} />
          </button>
        </form>
      ) : (
        <button className="market-price-badge" type="button" onClick={onEdit} aria-label={priceLabel}>
          <span>{formatUGX(food.price)}</span>
          <PencilLine size={12} aria-hidden="true" />
        </button>
      )}
    </article>
  )
}

function MarketPrices({
  foods,
  onPriceUpdate,
  query,
  onQueryChange,
  category,
  onCategoryChange,
  isLoading,
  loadError,
}: {
  foods: MarketFood[]
  onPriceUpdate: (id: string, price: number) => Promise<void>
  query: string
  onQueryChange: (value: string) => void
  category: (typeof filters)[number]
  onCategoryChange: (value: (typeof filters)[number]) => void
  isLoading: boolean
  loadError: string
}) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editPrice, setEditPrice] = useState('')
  const [updateError, setUpdateError] = useState('')

  async function savePrice(id: string, event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextPrice = Number(editPrice)
    if (!Number.isSafeInteger(nextPrice) || nextPrice < 1) return
    setUpdateError('')
    try {
      await onPriceUpdate(id, nextPrice)
      setEditingId(null)
      setEditPrice('')
    } catch (error) {
      setUpdateError(getApiErrorMessage(error, 'Could not update this market price.'))
    }
  }

  return (
    <section className="market-panel market-prices-panel" role="tabpanel" aria-label="Market Prices">
      <TabHeaderBanner
        eyebrow="SMARTER MARKET RUNS"
        title="Market prices"
        status={`${foods.length} foods`}
        image="/local-market-background.png"
      />
      <label className="market-search">
        <Search size={17} aria-hidden="true" />
        <span className="sr-only">Search local foods</span>
        <input
          type="search"
          placeholder="Search local foods..."
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
        />
        {query && <button type="button" aria-label="Clear search" onClick={() => onQueryChange('')}><X size={15} /></button>}
      </label>
      <div className="market-filters" aria-label="Filter foods by category">
        {filters.map((filter) => (
          <button
            key={filter}
            className={`market-filter${category === filter ? ' active' : ''}`}
            type="button"
            aria-pressed={category === filter}
            onClick={() => onCategoryChange(filter)}
          >
            {filter}
          </button>
        ))}
      </div>
      {loadError && <p className="profile-identity-note" role="alert">{loadError}</p>}
      {updateError && <p className="profile-identity-note" role="alert">{updateError}</p>}
      <div className="market-food-list" role="region" aria-label="Market price list" tabIndex={0} aria-live="polite">
        {isLoading ? Array.from({ length: 6 }, (_, index) => (
          <article className="market-food-skeleton" key={`market-skeleton-${index}`} aria-hidden="true">
            <span className="skeleton-thumbnail" />
            <span className="skeleton-copy"><i /><i /></span>
            <span className="skeleton-price" />
          </article>
        )) : loadError ? (
          <div className="market-empty"><p>Market prices could not be loaded.</p></div>
        ) : foods.length ? foods.map((food) => (
          <MarketFoodCard
            key={food.id}
            food={food}
            editing={editingId === food.id}
            editPrice={editPrice}
            onEdit={() => {
              setEditingId(food.id)
              setEditPrice(String(food.price))
            }}
            onCancel={() => setEditingId(null)}
            onPriceChange={setEditPrice}
            onSave={(event) => savePrice(food.id, event)}
          />
        )) : (
          <div className="market-empty">
            <Search size={20} />
            <p>No foods match those filters.</p>
            <button type="button" onClick={() => { onQueryChange(''); onCategoryChange('All') }}>Clear filters</button>
          </div>
        )}
      </div>
    </section>
  )
}

function MyKitchen({
  items,
  onStatusChange,
  onRestock,
}: {
  items: PantryItem[]
  onStatusChange: (id: string, status: PantryStatus) => void
  onRestock: (id: string) => void
}) {
  const inStock = items.filter((item) => item.status === 'Plenty').length

  return (
    <section className="market-panel kitchen-panel" role="tabpanel" aria-label="My Kitchen">
      <TabHeaderBanner
        eyebrow="YOUR HOSTEL PANTRY"
        title="Pantry check"
        status={`${inStock} in stock`}
        image="/images/pantry-banner.jpg"
      />
      <p className="market-section-hint">Update what you have so your plan stays realistic.</p>
      {items.length === 0 ? (
        <div className="market-empty"><Package size={22} /><p>Your pantry is empty. Check off a shopping item to add it.</p></div>
      ) : (
        <div className="pantry-list" role="region" aria-label="Pantry items" tabIndex={0}>
          {items.map((item) => (
            <article className="pantry-card" key={item.id}>
              <FoodThumbnail imageUrl={item.imageUrl} category={item.category} name={item.name} />
              <div className="pantry-copy">
                <h3>{item.name}</h3>
                <p>{item.quantity} {item.unit} · {formatUGX(item.price)}</p>
              </div>
              <div className="pantry-statuses" role="group" aria-label={`${item.name} pantry status`}>
                {pantryStatuses.map((option) => (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={item.status === option}
                    className={`pantry-status status-${option.toLowerCase()}${item.status === option ? ' selected' : ''}`}
                    onClick={() => onStatusChange(item.id, option)}
                  >
                    {option}
                  </button>
                ))}
              </div>
              {(item.status === 'Low' || item.status === 'Out') && (
                <button type="button" className="pantry-restock" onClick={() => onRestock(item.id)}>
                  <ShoppingCart size={14} /> Restock
                </button>
              )}
            </article>
          ))}
        </div>
      )}
      <div className="kitchen-tip"><Leaf size={16} /><span>Good pantry habits make every shilling go further.</span></div>
    </section>
  )
}

function ShoppingList({
  foods,
  items,
  onToggleStatus,
  onRemove,
  syncError,
}: {
  foods: MarketFood[]
  items: ShoppingItem[]
  onToggleStatus: (id: string) => void
  onRemove: (id: string) => void
  syncError: string
}) {
  const leftCount = items.filter((item) => item.status === 'left').length

  return (
    <section className="market-panel shopping-panel" role="tabpanel" aria-label="Shopping List">
      <TabHeaderBanner
        eyebrow="FOR TODAY'S MEALS"
        title="Shopping list"
        status={`${leftCount} left`}
        image="/images/shopping-banner.jpg"
      />
      <p className="market-section-hint">Mark items bought as you shop; they&apos;ll move straight to My Kitchen.</p>
      {syncError && <p className="profile-identity-note" role="status">Offline changes will sync when your connection returns.</p>}
      {items.length === 0 ? (
        <div className="market-empty"><ShoppingBasket size={22} /><p>Your list is clear. Add something you need.</p></div>
      ) : (
        <div className="shopping-list" role="region" aria-label="Shopping items" tabIndex={0}>
          {items.map((item) => {
            const price = getShoppingItemPrice(item, foods)
            return (
              <article className={`shopping-item${item.status === 'bought' ? ' bought' : ''}`} key={item.id}>
                <FoodThumbnail
                  imageUrl={foods.find((food) => food.id === item.marketPriceId)?.imageUrl ?? null}
                  category={foods.find((food) => food.id === item.marketPriceId)?.category.toLowerCase()}
                  name={item.name}
                />
                <span className="shopping-item-copy"><strong>{item.name}</strong><span>{item.quantity} {item.unit}</span></span>
                <span className="shopping-item-price">{price > 0 ? formatUGX(price) : 'No estimate'}</span>
                <button
                  className={`shopping-status${item.status === 'bought' ? ' bought' : ''}`}
                  type="button"
                  aria-pressed={item.status === 'bought'}
                  aria-label={`${item.status === 'left' ? 'Check off' : 'Uncheck'} ${item.name}`}
                  onClick={() => onToggleStatus(item.id)}
                >
                  {item.status === 'bought' && <Check size={13} aria-hidden="true" />}
                  {item.status === 'bought' ? 'Bought' : 'Check off'}
                </button>
                <button className="shopping-remove" type="button" aria-label={`Remove ${item.name}`} onClick={() => onRemove(item.id)}>
                  <Trash2 size={15} aria-hidden="true" />
                </button>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}

function MarketTotalBar({ foods, items }: { foods: MarketFood[]; items: ShoppingItem[] }) {
  const itemsLeft = items.filter((item) => item.status === 'left')
  const total = itemsLeft.reduce((sum, item) => {
    return sum + getShoppingItemPrice(item, foods)
  }, 0)

  return (
  <div className="market-total-bar" role="status" aria-live="polite">
  <div className="market-total-label"><ShoppingCart size={18} /><span><strong>Left to buy</strong><small>{itemsLeft.length} items on your list</small><strong className="market-total-value">{formatUGX(total)}</strong></span></div>
  </div>
  )
}

function AddFoodDialog({
  onClose,
  onAdd,
}: {
  onClose: () => void
  onAdd: (food: { item_name: string; quantity: number; unit: string; price: number; category: 'grains' | 'proteins' | 'veggies' | 'other' }) => Promise<void>
}) {
  const [name, setName] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [unit, setUnit] = useState<MarketUnit>('kg')
  const [price, setPrice] = useState('')
  const [category, setCategory] = useState<FoodCategory>('Grains')
  const [error, setError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  async function submitFood(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const numericQuantity = Number(quantity)
    const numericPrice = Number(price)
    if (!name.trim() || !Number.isSafeInteger(numericQuantity) || numericQuantity <= 0 || !Number.isSafeInteger(numericPrice) || numericPrice < 1) return
    const categoryValue = category === 'Grains' ? 'grains' : category === 'Proteins' ? 'proteins' : category === 'Veggies' ? 'veggies' : 'other'
    setIsSaving(true)
    setError('')
    try {
      await onAdd({
        item_name: name.trim(),
        quantity: numericQuantity,
        unit,
        price: numericPrice,
        category: categoryValue,
      })
      onClose()
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Could not add this food.'))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="food-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section
        className="food-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-food-title"
        onKeyDown={(event) => { if (event.key === 'Escape') onClose() }}
      >
        <div className="food-modal-heading">
          <div className="food-modal-icon"><Plus size={19} /></div>
          <button type="button" className="food-modal-close" onClick={onClose} aria-label="Close add food dialog"><X size={18} /></button>
        </div>
        <p className="market-eyebrow">GROW YOUR MARKET GUIDE</p>
        <h2 id="add-food-title">Add a food</h2>
        <p className="food-modal-description">Add a local ingredient with its quantity, unit, and market price.</p>
        <form onSubmit={submitFood} onKeyDown={(event) => {
          if (event.key === 'Enter' && (event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault()
        }}>
          <label className="market-field"><span>Food name</span><input autoFocus required maxLength={80} value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Sweet potatoes" /></label>
          <div className="market-form-row">
            <label className="market-field"><span>Quantity</span><input required type="number" min="1" step="1" inputMode="numeric" value={quantity} onChange={(event) => setQuantity(event.target.value)} placeholder="1" /></label>
            <label className="market-field"><span>Unit</span>
              <select required value={unit} onChange={(event) => setUnit(event.target.value as MarketUnit)}>
                {marketUnits.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
          </div>
          <label className="market-field"><span>Category</span>
            <select required value={category} onChange={(event) => setCategory(event.target.value as FoodCategory)}>
              <option>Grains</option>
              <option>Proteins</option>
              <option>Veggies</option>
              <option>Other</option>
            </select>
          </label>
          <label className="market-field"><span>Price (UGX)</span><input required type="number" min="1" step="1" inputMode="numeric" value={price} onChange={(event) => setPrice(event.target.value)} placeholder="2,500" /></label>
          {error && <p className="profile-identity-note" role="alert">{error}</p>}
          <button className="food-modal-submit" type="submit" disabled={isSaving}>
            {isSaving ? <LoaderCircle size={17} className="animate-spin" aria-hidden="true" /> : <Plus size={17} />}
            {isSaving ? 'Adding…' : 'Add food to market'}
          </button>
        </form>
      </section>
    </div>
  )
}

function AddShoppingItemDialog({
  onClose,
  onAdd,
  foods,
}: {
  onClose: () => void
  onAdd: (item: ShoppingItem) => void
  foods: MarketFood[]
}) {
  const [name, setName] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [unit, setUnit] = useState<MarketUnit>('kg')
  const [price, setPrice] = useState('')
  const [marketPriceId, setMarketPriceId] = useState<string | null>(null)
  const [unitPrice, setUnitPrice] = useState(0)
  const [showMatches, setShowMatches] = useState(false)

  const matches = foods.filter((food) => food.name.toLowerCase().includes(name.trim().toLowerCase())).slice(0, 6)

  function selectMarketFood(food: MarketFood) {
    setName(food.name)
    setUnit(food.unit)
    setQuantity(String(food.quantity || 1))
    setMarketPriceId(food.id)
    const nextUnitPrice = food.price / (food.quantity || 1)
    setUnitPrice(nextUnitPrice)
    setPrice(String(Math.round(nextUnitPrice * (food.quantity || 1))))
    setShowMatches(false)
  }

  function submitItem(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const numericQuantity = Number(quantity)
    const numericPrice = price.trim() ? Number(price) : 0
    if (!name.trim() || !Number.isFinite(numericQuantity) || numericQuantity < 0.25 || !Number.isSafeInteger(numericPrice) || numericPrice < 0) return
    const clientId = crypto.randomUUID()
    onAdd({
      id: clientId,
      clientId,
      name: name.trim(),
      quantity: numericQuantity,
      unit,
      price: numericPrice,
      marketPriceId,
      status: 'left',
      syncStatus: 'pending',
    })
  }

  return (
    <div className="food-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section
        className="food-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-shopping-item-title"
        onKeyDown={(event) => { if (event.key === 'Escape') onClose() }}
      >
        <div className="food-modal-heading">
          <div className="food-modal-icon"><Plus size={19} /></div>
          <button type="button" className="food-modal-close" onClick={onClose} aria-label="Close add shopping item dialog"><X size={18} /></button>
        </div>
        <p className="market-eyebrow">YOUR MARKET RUN</p>
        <h2 id="add-shopping-item-title">Add to shopping list</h2>
        <p className="food-modal-description">Items start as left. Mark them bought to add them to My Kitchen.</p>
        <form onSubmit={submitItem} onKeyDown={(event) => {
          if (event.key === 'Enter' && (event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault()
        }}>
          <label className="market-field market-autocomplete"><span>Item name</span>
            <input
              autoFocus
              required
              maxLength={80}
              value={name}
              onFocus={() => setShowMatches(true)}
              onChange={(event) => {
                setName(event.target.value)
                setMarketPriceId(null)
                setShowMatches(true)
              }}
              placeholder="e.g. Milk"
            />
            {showMatches && name.trim() && matches.length > 0 && (
              <div className="market-autocomplete-results">
                {matches.map((food) => (
                  <button type="button" key={food.id} onClick={() => selectMarketFood(food)}>
                    <FoodThumbnail imageUrl={food.imageUrl} category={food.category} name={food.name} />
                    <span><strong>{food.name}</strong><small>{food.quantity} {food.unit} · {formatUGX(food.price)}</small></span>
                  </button>
                ))}
              </div>
            )}
          </label>
          <div className="market-form-row">
            <label className="market-field"><span>Quantity</span><input required type="number" min="0.25" step="0.25" inputMode="decimal" value={quantity} onChange={(event) => {
              setQuantity(event.target.value)
              if (unitPrice > 0) setPrice(String(Math.round(unitPrice * Number(event.target.value))))
            }} /></label>
            <label className="market-field"><span>Unit</span>
              <select required value={unit} onChange={(event) => {
                const nextUnit = event.target.value as MarketUnit
                setUnit(nextUnit)
                if (marketPriceId) {
                  const matching = foods.find((food) => food.id === marketPriceId && food.unit === nextUnit)
                  if (matching) {
                    const nextUnitPrice = matching.price / (matching.quantity || 1)
                    setUnitPrice(nextUnitPrice)
                    setPrice(String(Math.round(nextUnitPrice * Number(quantity))))
                  } else if (unitPrice > 0) {
                    const nextUnitPrice = getCompatibleUnitPrice(unit, nextUnit, unitPrice)
                    setUnitPrice(nextUnitPrice)
                    setPrice(String(Math.round(nextUnitPrice * Number(quantity))))
                  }
                }
              }}>
                {marketUnits.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
          </div>
          <label className="market-field"><span>Estimated price (UGX, optional)</span><input type="number" min="0" step="1" inputMode="numeric" value={price} onChange={(event) => setPrice(event.target.value)} placeholder="e.g. 4,000" /></label>
          <button className="food-modal-submit" type="submit"><Plus size={17} /> Add to shopping list</button>
        </form>
      </section>
    </div>
  )
}

function AddPantryItemDialog({
  onClose,
  onAdd,
  foods,
}: {
  onClose: () => void
  onAdd: (input: { market_price?: string | null; item_name: string; status: 'plenty' | 'low' | 'out'; quantity: number; unit: string; price: number }) => Promise<void>
  foods: MarketFood[]
}) {
  const [name, setName] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [unit, setUnit] = useState<MarketUnit>('piece')
  const [price, setPrice] = useState('')
  const [status, setStatus] = useState<'plenty' | 'low' | 'out'>('plenty')
  const [marketPriceId, setMarketPriceId] = useState<string | null>(null)
  const [unitPrice, setUnitPrice] = useState(0)
  const [showMatches, setShowMatches] = useState(false)
  const [error, setError] = useState('')

  const matches = foods.filter((food) => food.name.toLowerCase().includes(name.trim().toLowerCase())).slice(0, 6)

  function selectMarketFood(food: MarketFood) {
    setName(food.name)
    setUnit(food.unit)
    setQuantity(String(food.quantity || 1))
    setMarketPriceId(food.id)
    const nextUnitPrice = food.price / (food.quantity || 1)
    setUnitPrice(nextUnitPrice)
    setPrice(String(Math.round(nextUnitPrice * (food.quantity || 1))))
    setShowMatches(false)
  }

  async function submitItem(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const numericQuantity = Number(quantity)
    const numericPrice = price.trim() ? Number(price) : 0
    if (!name.trim() || !Number.isFinite(numericQuantity) || numericQuantity < 0.25 || !Number.isSafeInteger(numericPrice) || numericPrice < 0) return
    setError('')
    try {
      await onAdd({
        market_price: marketPriceId,
        item_name: name.trim(),
        status,
        quantity: numericQuantity,
        unit,
        price: numericPrice,
      })
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Could not add this pantry item.'))
    }
  }

  return (
    <div className="food-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="food-modal" role="dialog" aria-modal="true" aria-labelledby="add-pantry-title">
        <div className="food-modal-heading">
          <div className="food-modal-icon"><Plus size={19} /></div>
          <button type="button" className="food-modal-close" onClick={onClose} aria-label="Close add pantry dialog"><X size={18} /></button>
        </div>
        <p className="market-eyebrow">MY KITCHEN</p>
        <h2 id="add-pantry-title">Add pantry item</h2>
        <form onSubmit={submitItem}>
          <label className="market-field market-autocomplete"><span>Item name</span>
            <input autoFocus required maxLength={80} value={name} onFocus={() => setShowMatches(true)} onChange={(event) => { setName(event.target.value); setMarketPriceId(null); setShowMatches(true) }} placeholder="e.g. Beans" />
            {showMatches && name.trim() && matches.length > 0 && (
              <div className="market-autocomplete-results">
                {matches.map((food) => (
                  <button type="button" key={food.id} onClick={() => selectMarketFood(food)}>
                    <FoodThumbnail imageUrl={food.imageUrl} category={food.category} name={food.name} />
                    <span><strong>{food.name}</strong><small>{food.quantity} {food.unit} · {formatUGX(food.price)}</small></span>
                  </button>
                ))}
              </div>
            )}
          </label>
          <div className="market-form-row">
            <label className="market-field"><span>Quantity</span><input required type="number" min="0.25" step="0.25" value={quantity} onChange={(event) => { setQuantity(event.target.value); if (unitPrice > 0) setPrice(String(Math.round(unitPrice * Number(event.target.value)))) }} /></label>
            <label className="market-field"><span>Unit</span><select required value={unit} onChange={(event) => setUnit(event.target.value as MarketUnit)}>{marketUnits.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}</select></label>
          </div>
          <label className="market-field"><span>Price (UGX)</span><input required type="number" min="0" step="1" value={price} onChange={(event) => setPrice(event.target.value)} /></label>
          <label className="market-field"><span>Stock status</span><select value={status} onChange={(event) => setStatus(event.target.value as 'plenty' | 'low' | 'out')}><option value="plenty">Plenty</option><option value="low">Low</option><option value="out">Out</option></select></label>
          {error && <p className="profile-identity-note" role="alert">{error}</p>}
          <button className="food-modal-submit" type="submit"><Plus size={17} /> Add pantry item</button>
        </form>
      </section>
    </div>
  )
}

export function KitchenMarketView() {
  const [activeSection, setActiveSection] = useState<MarketSection>('Market Prices')
  const [foods, setFoods] = useState<MarketFood[]>([])
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [category, setCategory] = useState<(typeof filters)[number]>('All')
  const [isLoadingFoods, setIsLoadingFoods] = useState(true)
  const [marketError, setMarketError] = useState('')
  const [marketRefreshKey, setMarketRefreshKey] = useState(0)
  const [shoppingItems, setShoppingItems] = useState(initialShoppingItems)
  const [shoppingUserId, setShoppingUserId] = useState<number | null>(null)
  const [shoppingReady, setShoppingReady] = useState(false)
  const [syncError, setSyncError] = useState('')
  const hasLoadedShoppingRef = useRef(false)
  const [pantryItems, setPantryItems] = useState<PantryItem[]>([])
  const [foodDialogOpen, setFoodDialogOpen] = useState(false)
  const [shoppingDialogOpen, setShoppingDialogOpen] = useState(false)
  const [pantryDialogOpen, setPantryDialogOpen] = useState(false)

  useEffect(() => {
    let active = true
    getPantryItems()
      .then((items) => {
        if (active) setPantryItems(items.map(fromServerPantryItem))
      })
      .catch(() => undefined)
    getProfile()
      .then((profile) => {
        if (!active) return
        setShoppingItems(readLocalShoppingItems(profile.user_id))
        setShoppingUserId(profile.user_id)
        setShoppingReady(true)
      })
      .catch(() => {
        if (active) setShoppingReady(true)
      })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!shoppingReady || shoppingUserId === null) return
    const storageKey = getShoppingStorageKey(shoppingUserId)
    window.localStorage.setItem(storageKey, JSON.stringify(shoppingItems))
    const pendingItems = shoppingItems.filter((item) => item.syncStatus !== 'synced')
    const shouldSync = pendingItems.length > 0 || !hasLoadedShoppingRef.current
    if (!shouldSync) return

    let active = true
    const syncNow = async () => {
      if (!navigator.onLine) return
      try {
        const payload = pendingItems.map((item) => item.syncStatus === 'deleted'
          ? { client_id: item.clientId, is_deleted: true as const }
          : toSyncItem(item))
        const serverItems = (await syncShoppingList(payload)).map(fromServerShoppingItem)
        if (!active) return
        hasLoadedShoppingRef.current = true
        setSyncError('')
        setShoppingItems((current) => {
          const currentById = new Map(current.map((item) => [item.clientId, item]))
          const pendingById = new Map(pendingItems.map((item) => [item.clientId, item]))
          const extraLocalItems: ShoppingItem[] = []
          const reconciled = serverItems.map((serverItem) => {
            const currentItem = currentById.get(serverItem.clientId)
            const sentItem = pendingById.get(serverItem.clientId)
            if (currentItem?.syncStatus === 'deleted' && currentItem !== sentItem) {
              extraLocalItems.push(currentItem)
              return null
            }
            if (currentItem?.syncStatus === 'pending' && (
              currentItem !== sentItem ||
              currentItem.name !== serverItem.name ||
              currentItem.quantity !== serverItem.quantity ||
              currentItem.unit !== serverItem.unit ||
              currentItem.price !== serverItem.price ||
              currentItem.status !== serverItem.status
            )) {
              extraLocalItems.push(currentItem)
              return null
            }
            return serverItem
          }).filter((item): item is ShoppingItem => item !== null)

          for (const currentItem of current) {
            const sentItem = pendingById.get(currentItem.clientId)
            if (currentItem.syncStatus === 'deleted' && currentItem !== sentItem) extraLocalItems.push(currentItem)
            if (currentItem.syncStatus === 'pending' && !serverItems.some((item) => item.clientId === currentItem.clientId)) {
              extraLocalItems.push(currentItem)
            }
          }
          const reconciledIds = new Set(reconciled.map((item) => item.clientId))
          return [...extraLocalItems.filter((item) => !reconciledIds.has(item.clientId)), ...reconciled]
        })
      } catch {
        if (active) setSyncError('pending')
      }
    }

    const timer = window.setTimeout(syncNow, pendingItems.length ? 450 : 0)
    window.addEventListener('online', syncNow)
    return () => {
      active = false
      window.clearTimeout(timer)
      window.removeEventListener('online', syncNow)
    }
  }, [shoppingItems, shoppingReady, shoppingUserId])

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query.trim()), 300)
    return () => window.clearTimeout(timer)
  }, [query])

  useEffect(() => {
    let active = true
    setIsLoadingFoods(true)
    setMarketError('')
    getMarketPrices({
      search: debouncedQuery,
      category: category.toLowerCase(),
    })
      .then((items) => {
        if (active) setFoods(items.map(toMarketFood))
      })
      .catch((error: unknown) => {
        if (active) setMarketError(getApiErrorMessage(error, 'Could not load market prices.'))
      })
      .finally(() => {
        if (active) setIsLoadingFoods(false)
      })
    return () => { active = false }
  }, [debouncedQuery, category, marketRefreshKey])

  async function toggleShoppingStatus(id: string) {
    const item = shoppingItems.find((shoppingItem) => shoppingItem.id === id)
    if (!item) return

    if (item.status === 'bought') {
      setShoppingItems((current) => current.map((shoppingItem) => (
        shoppingItem.id === id ? { ...shoppingItem, status: 'left', syncStatus: 'pending' } : shoppingItem
      )))
      return
    }

    try {
      const result = await checkOffShoppingItem(item.id)
      setShoppingItems((current) => current.map((shoppingItem) => (
        shoppingItem.id === id
          ? { ...shoppingItem, status: 'bought' as ShoppingStatus, marketPriceId: result.shopping_item.market_price, syncStatus: 'synced' as SyncStatus }
          : shoppingItem
      )))
      setPantryItems((current) => {
        const pantryItem = fromServerPantryItem(result.pantry_item)
        return current.some((entry) => entry.id === pantryItem.id)
          ? current.map((entry) => entry.id === pantryItem.id ? pantryItem : entry)
          : [pantryItem, ...current]
      })
    } catch (error) {
      setSyncError(getApiErrorMessage(error, 'Could not check off this item.'))
    }
  }

  async function updatePantryStatus(id: string, status: PantryStatus) {
    const serverStatus = status.toLowerCase() as 'plenty' | 'low' | 'out'
    setPantryItems((current) => current.map((item) => item.id === id ? { ...item, status } : item))
    try {
      await patchPantryItem(id, { status: serverStatus })
    } catch (error) {
      setSyncError(getApiErrorMessage(error, 'Could not update pantry status.'))
    }
  }

  async function restockPantryItem(id: string) {
    try {
      const shoppingItem = await restockPantryItemApi(id)
      setShoppingItems((current) => {
        const converted = fromServerShoppingItem(shoppingItem)
        return current.some((item) => item.clientId === converted.clientId)
          ? current.map((item) => item.clientId === converted.clientId ? converted : item)
          : [converted, ...current]
      })
      setActiveSection('Shopping List')
    } catch (error) {
      setSyncError(getApiErrorMessage(error, 'Could not restock this item.'))
    }
  }

  async function updateFoodPrice(id: string, price: number) {
    const item = await patchMarketPrice(id, { price })
    setFoods((current) => current.map((food) => food.id === id ? toMarketFood(item) : food))
    setMarketRefreshKey((current) => current + 1)
  }

  async function addFood(food: { item_name: string; quantity: number; unit: string; price: number; category: 'grains' | 'proteins' | 'veggies' | 'other' }) {
    await createMarketPrice(food)
    setQuery('')
    setCategory('All')
    setMarketRefreshKey((current) => current + 1)
    setActiveSection('Market Prices')
  }

  async function addPantryItem(input: { market_price?: string | null; item_name: string; status: 'plenty' | 'low' | 'out'; quantity: number; unit: string; price: number }) {
    const created = await createPantryItem(input)
    const pantryItem = fromServerPantryItem(created)
    setPantryItems((current) => {
      const existing = current.find((item) => item.id === pantryItem.id)
      return existing
        ? current.map((item) => item.id === pantryItem.id ? pantryItem : item)
        : [pantryItem, ...current]
    })
    setPantryDialogOpen(false)
  }

  function addShoppingItem(item: ShoppingItem) {
    setShoppingItems((current) => [item, ...current])
    setShoppingDialogOpen(false)
  }

  function removeShoppingItem(id: string) {
    setShoppingItems((current) => current.map((item) => (
      item.id === id ? { ...item, syncStatus: 'deleted' } : item
    )))
  }

  return (
    <>
      <KitchenMarketHeader />
      <main
        className={`screen-content market-screen${activeSection === 'Market Prices' ? ' market-prices-screen' : activeSection === 'Shopping List' ? ' shopping-list-screen' : activeSection === 'My Kitchen' ? ' kitchen-screen' : ''}`}
        aria-label="Kitchen and market"
      >
        <SectionSwitcher active={activeSection} onChange={setActiveSection} />
        {activeSection === 'Market Prices' && (
          <MarketPrices
            foods={foods}
            onPriceUpdate={updateFoodPrice}
            query={query}
            onQueryChange={setQuery}
            category={category}
            onCategoryChange={setCategory}
            isLoading={isLoadingFoods}
            loadError={marketError}
          />
        )}
        {activeSection === 'My Kitchen' && (
          <MyKitchen items={pantryItems} onStatusChange={updatePantryStatus} onRestock={restockPantryItem} />
        )}
        {activeSection === 'Shopping List' && (
          <ShoppingList
            foods={foods}
            items={shoppingItems.filter((item) => item.syncStatus !== 'deleted')}
            onToggleStatus={toggleShoppingStatus}
            onRemove={removeShoppingItem}
            syncError={syncError}
          />
        )}
      </main>
      {(activeSection === 'Shopping List' || activeSection === 'Market Prices' || activeSection === 'My Kitchen') && (
        <div className={`market-footer${activeSection === 'Shopping List' ? ' shopping-footer' : ''}`}>
          {activeSection === 'Shopping List' && <MarketTotalBar foods={foods} items={shoppingItems} />}
          <button
            className="market-add-button"
            type="button"
            onClick={() => activeSection === 'Market Prices' ? setFoodDialogOpen(true) : activeSection === 'Shopping List' ? setShoppingDialogOpen(true) : setPantryDialogOpen(true)}
          >
            <Plus size={18} strokeWidth={2.2} aria-hidden="true" />
            {activeSection === 'Market Prices' ? 'Add Food' : activeSection === 'My Kitchen' ? 'Add pantry' : 'Add item'}
          </button>
        </div>
      )}
      {foodDialogOpen && <AddFoodDialog onClose={() => setFoodDialogOpen(false)} onAdd={addFood} />}
      {shoppingDialogOpen && <AddShoppingItemDialog foods={foods} onClose={() => setShoppingDialogOpen(false)} onAdd={addShoppingItem} />}
      {pantryDialogOpen && <AddPantryItemDialog foods={foods} onClose={() => setPantryDialogOpen(false)} onAdd={addPantryItem} />}
    </>
  )
}
