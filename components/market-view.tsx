'use client'

import { useEffect, useState } from 'react'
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
  type LucideIcon,
} from 'lucide-react'
import {
  createMarketPrice,
  getApiErrorMessage,
  getMarketPrices,
  patchMarketPrice,
  type MarketPriceData,
} from '@/lib/django-api'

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
    unit: item.unit,
    price: Number(item.price),
    category,
    icon,
  }
}

type ShoppingStatus = 'bought' | 'left'

type ShoppingItem = {
  id: string
  name: string
  unit: string
  price: number
  foodId?: string
  pantryId?: string
  status: ShoppingStatus
}

type PantryItem = {
  id: string
  name: string
  detail: string
}

const sections: MarketSection[] = ['My Kitchen', 'Market Prices', 'Shopping List']
const filters = ['All', 'Grains', 'Proteins', 'Veggies'] as const
const pantryStatuses: PantryStatus[] = ['Plenty', 'Low', 'Out']

const initialPantryItems: PantryItem[] = [
  { id: 'pantry-posho', name: 'Posho flour', detail: 'Maize flour · 1 kg bag' },
  { id: 'pantry-beans', name: 'Beans', detail: 'Nambale · dry goods' },
  { id: 'pantry-eggs', name: 'Eggs', detail: 'Keep chilled if possible' },
  { id: 'pantry-groundnuts', name: 'Groundnuts', detail: 'Pounded · cooking staple' },
  { id: 'pantry-veggies', name: 'Tomatoes & onions', detail: 'Fresh produce' },
]

const initialPantryStatus: Record<string, PantryStatus> = {
  'pantry-posho': 'Plenty',
  'pantry-beans': 'Low',
  'pantry-eggs': 'Out',
  'pantry-groundnuts': 'Low',
  'pantry-veggies': 'Plenty',
}

const initialShoppingItems: ShoppingItem[] = [
  { id: 'shop-posho', name: 'Posho (Maize Flour)', unit: '1 kg', price: 2500, foodId: 'posho', pantryId: 'pantry-posho', status: 'left' },
  { id: 'shop-beans', name: 'Beans (Nambale)', unit: '1 kg', price: 4500, foodId: 'beans', pantryId: 'pantry-beans', status: 'left' },
  { id: 'shop-eggs', name: 'Eggs', unit: '1 Tray (30)', price: 12000, foodId: 'eggs', pantryId: 'pantry-eggs', status: 'left' },
  { id: 'shop-groundnuts', name: 'Groundnuts (Pounded)', unit: '500g', price: 3500, foodId: 'groundnuts', pantryId: 'pantry-groundnuts', status: 'left' },
  { id: 'shop-tomatoes', name: 'Tomatoes & Onions', unit: '1 Heap', price: 1500, foodId: 'tomatoes', pantryId: 'pantry-veggies', status: 'left' },
  { id: 'shop-rice', name: 'Rice', unit: '1 kg', price: 3800, status: 'left' },
  { id: 'shop-avocado', name: 'Avocado', unit: '1 piece', price: 1000, status: 'left' },
]

function findPantryIdForShoppingItem(item: ShoppingItem) {
  if (item.pantryId) return item.pantryId
  const normalizedName = item.name.toLowerCase().replace(/[^a-z0-9]/g, '')
  return initialPantryItems.find((pantryItem) => pantryItem.name.toLowerCase().replace(/[^a-z0-9]/g, '') === normalizedName)?.id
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
  const FoodIcon = food.icon
  const foodAmount = `${food.quantity} ${food.unit}`
  const priceLabel = `Edit price for ${food.name}, ${foodAmount}`

  return (
    <article className="market-food-card">
      <div className="market-food-icon"><FoodIcon size={20} strokeWidth={1.8} /></div>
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
      <div className="market-view-heading">
        <div>
          <p className="market-eyebrow">SMARTER MARKET RUNS</p>
          <h2>Market prices</h2>
        </div>
        <span className="market-count">{foods.length} foods</span>
      </div>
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
        {isLoading ? <p className="market-section-hint" role="status">Loading market prices…</p> : loadError ? (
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
  shoppingItems,
  statuses,
  onStatusChange,
}: {
  shoppingItems: ShoppingItem[]
  statuses: Record<string, PantryStatus>
  onStatusChange: (id: string, status: PantryStatus) => void
}) {
  const boughtItems = shoppingItems.filter((item) => item.status === 'bought')
  const boughtPantryIds = new Set(
    boughtItems.map(findPantryIdForShoppingItem).filter((id): id is string => Boolean(id)),
  )
  const additionalItems: PantryItem[] = boughtItems
    .filter((item) => !findPantryIdForShoppingItem(item))
    .map((item) => ({
      id: `shopping-${item.id}`,
      name: item.name,
      detail: `${item.unit} · Added from shopping list`,
    }))
  const visibleItems = [...initialPantryItems, ...additionalItems]
  const getStatus = (item: PantryItem) => statuses[item.id] ?? (
    boughtPantryIds.has(item.id) ? 'Plenty' : initialPantryStatus[item.id] ?? 'Plenty'
  )
  const inStock = visibleItems.filter((item) => getStatus(item) === 'Plenty').length

  return (
    <section className="market-panel kitchen-panel" role="tabpanel" aria-label="My Kitchen">
      <div className="market-view-heading">
        <div>
          <p className="market-eyebrow">YOUR HOSTEL PANTRY</p>
          <h2>Pantry check</h2>
        </div>
        <span className="pantry-summary"><CircleCheck size={14} /> {inStock} in stock</span>
      </div>
      <p className="market-section-hint">Update what you have so your plan stays realistic.</p>
      <div className="pantry-list" role="region" aria-label="Pantry items" tabIndex={0}>
        {visibleItems.map((item) => {
          const status = getStatus(item)
          return (
            <article className="pantry-card" key={item.id}>
              <div className="pantry-item-icon"><Package size={18} /></div>
              <div className="pantry-copy">
                <h3>{item.name}</h3>
                <p>{item.detail}</p>
              </div>
              <div className="pantry-statuses" role="group" aria-label={`${item.name} pantry status`}>
                {pantryStatuses.map((option) => (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={status === option}
                    className={`pantry-status status-${option.toLowerCase()}${status === option ? ' selected' : ''}`}
                    onClick={() => onStatusChange(item.id, option)}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </article>
          )
        })}
      </div>
      <div className="kitchen-tip"><Leaf size={16} /><span>Good pantry habits make every shilling go further.</span></div>
    </section>
  )
}

function ShoppingList({
  foods,
  items,
  onToggleStatus,
}: {
  foods: MarketFood[]
  items: ShoppingItem[]
  onToggleStatus: (id: string) => void
}) {
  const leftCount = items.filter((item) => item.status === 'left').length

  return (
    <section className="market-panel shopping-panel" role="tabpanel" aria-label="Shopping List">
      <div className="market-view-heading">
        <div>
          <p className="market-eyebrow">FOR TODAY&apos;S MEALS</p>
          <h2>Shopping list</h2>
        </div>
        <span className="market-count">{leftCount} left</span>
      </div>
      <p className="market-section-hint">Mark items bought as you shop; they&apos;ll move straight to My Kitchen.</p>
      {items.length === 0 ? (
        <div className="market-empty"><ShoppingBasket size={22} /><p>Your list is clear. Add something you need.</p></div>
      ) : (
        <div className="shopping-list" role="region" aria-label="Shopping items" tabIndex={0}>
          {items.map((item) => {
            const price = getShoppingItemPrice(item, foods)
            return (
              <article className={`shopping-item${item.status === 'bought' ? ' bought' : ''}`} key={item.id}>
                <span className="shopping-item-copy"><strong>{item.name}</strong><span>{item.unit}</span></span>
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
                <option value="kg">kg</option>
                <option value="g">g</option>
                <option value="tonne">tonne</option>
                <option value="L">L</option>
                <option value="ml">ml</option>
                <option value="jerrycan_20l">20L jerrycan</option>
                <option value="jerrycan_5l">5L jerrycan</option>
                <option value="pack">pack</option>
                <option value="piece">piece</option>
                <option value="dozen">dozen</option>
                <option value="tray">tray</option>
                <option value="crate">crate</option>
                <option value="box">box</option>
                <option value="bunch">bunch</option>
                <option value="cluster">cluster</option>
                <option value="sack">sack</option>
                <option value="basin">basin</option>
                <option value="tin">tin</option>
                <option value="heap">heap</option>
                <option value="cup">cup</option>
                <option value="bottle">bottle</option>
                <option value="roll">roll</option>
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
}: {
  onClose: () => void
  onAdd: (item: ShoppingItem) => void
}) {
  const [name, setName] = useState('')
  const [unit, setUnit] = useState('')
  const [price, setPrice] = useState('')

  function submitItem(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const numericPrice = price.trim() ? Number(price) : 0
    if (!name.trim() || !unit.trim() || !Number.isSafeInteger(numericPrice) || numericPrice < 0) return
    onAdd({
      id: `shopping-${crypto.randomUUID()}`,
      name: name.trim(),
      unit: unit.trim(),
      price: numericPrice,
      status: 'left',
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
          <label className="market-field"><span>Item name</span><input autoFocus required maxLength={80} value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Milk" /></label>
          <label className="market-field"><span>Amount or unit</span><input required maxLength={30} value={unit} onChange={(event) => setUnit(event.target.value)} placeholder="e.g. 1 litre" /></label>
          <label className="market-field"><span>Estimated price (UGX, optional)</span><input type="number" min="0" step="1" inputMode="numeric" value={price} onChange={(event) => setPrice(event.target.value)} placeholder="e.g. 4,000" /></label>
          <button className="food-modal-submit" type="submit"><Plus size={17} /> Add to shopping list</button>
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
  const [pantryStatuses, setPantryStatuses] = useState(initialPantryStatus)
  const [foodDialogOpen, setFoodDialogOpen] = useState(false)
  const [shoppingDialogOpen, setShoppingDialogOpen] = useState(false)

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

  function toggleShoppingStatus(id: string) {
    const item = shoppingItems.find((shoppingItem) => shoppingItem.id === id)
    if (!item) return
    const nextStatus: ShoppingStatus = item.status === 'bought' ? 'left' : 'bought'
    const pantryId = findPantryIdForShoppingItem(item)
    const pantryKey = pantryId ?? `shopping-${item.id}`

    setShoppingItems((current) => current.map((shoppingItem) => (
      shoppingItem.id === id ? { ...shoppingItem, status: nextStatus } : shoppingItem
    )))
    setPantryStatuses((current) => {
      if (nextStatus === 'bought') return { ...current, [pantryKey]: 'Plenty' }
      const next = { ...current }
      if (pantryId) next[pantryId] = initialPantryStatus[pantryId] ?? 'Out'
      else delete next[pantryKey]
      return next
    })
  }

  function updatePantryStatus(id: string, status: PantryStatus) {
    setPantryStatuses((current) => ({ ...current, [id]: status }))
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

  function addShoppingItem(item: ShoppingItem) {
    setShoppingItems((current) => [item, ...current])
    setShoppingDialogOpen(false)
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
          <MyKitchen shoppingItems={shoppingItems} statuses={pantryStatuses} onStatusChange={updatePantryStatus} />
        )}
        {activeSection === 'Shopping List' && (
          <ShoppingList
            foods={foods}
            items={shoppingItems}
            onToggleStatus={toggleShoppingStatus}
          />
        )}
      </main>
      {(activeSection === 'Shopping List' || activeSection === 'Market Prices') && (
        <div className={`market-footer${activeSection === 'Shopping List' ? ' shopping-footer' : ''}`}>
          {activeSection === 'Shopping List' && <MarketTotalBar foods={foods} items={shoppingItems} />}
          <button
            className="market-add-button"
            type="button"
            onClick={() => activeSection === 'Market Prices' ? setFoodDialogOpen(true) : setShoppingDialogOpen(true)}
          >
            <Plus size={18} strokeWidth={2.2} aria-hidden="true" />
            {activeSection === 'Market Prices' ? 'Add Food' : 'Add item'}
          </button>
        </div>
      )}
      {foodDialogOpen && <AddFoodDialog onClose={() => setFoodDialogOpen(false)} onAdd={addFood} />}
      {shoppingDialogOpen && <AddShoppingItemDialog onClose={() => setShoppingDialogOpen(false)} onAdd={addShoppingItem} />}
    </>
  )
}
