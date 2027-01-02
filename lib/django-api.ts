import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios'

// Read the public Django URL from the environment or use the local backend for development.
const djangoUrl = process.env.NEXT_PUBLIC_DJANGO_API_URL ?? 'http://localhost:8000'

// Create one reusable Axios client for browser requests that go directly to Django.
export const djangoApi = axios.create({
    // Prefix endpoint paths with Django's API and version base.
    baseURL: `${djangoUrl}/api/v1`,
    // Stop an unanswered request after 10 seconds.
    timeout: 10000,
    // Include Django cookies, including HttpOnly JWT cookies, on cross-origin requests.
    withCredentials: true,
    headers: { Accept: 'application/json' }
})

export type ProfileData = {
    id: number
        user_id: number
    username: string
    full_name: string
    email: string
    avatar_url: string | null
    diet_goal: 'remain_fit' | 'gain_weight'
    budget_period: 'daily' | 'weekly' | 'monthly'
    budget_price: number
    daily_budget: number
    currency: string
    allergies: string[]
    favorite_foods: string[]
    has_password: boolean
    auth_provider: string
}

export type ShoppingListItemData = {
    id: string
    client_id: string
    market_price: string | null
    item_name: string
    quantity: number
    unit: string
    estimated_price: number
    currency: string
    is_bought: boolean
    display_name: string
    image_url: string | null
    category: 'grains' | 'proteins' | 'veggies' | 'other' | 'Other'
    created_at: string
    updated_at: string
}

export type ShoppingListSyncItem = (Pick<
    ShoppingListItemData,
    'client_id' | 'item_name' | 'quantity' | 'unit' | 'estimated_price' | 'is_bought'
> & { market_price?: string | null }) | { client_id: string; is_deleted: true }

export type MarketPriceData = {
    id: string
    item_name: string
    category: 'grains' | 'proteins' | 'veggies' | 'other'
    price: string
    unit: string
    quantity: number
    image_url: string | null
    currency: string
    is_custom: boolean
    updated_at: string
}

export type PantryItemData = {
    id: string
    market_price: string | null
    item_name: string
    display_name: string
    status: 'plenty' | 'low' | 'out'
    quantity: string
    unit: string
    price: string
    currency: string
    image_url: string | null
    category: 'grains' | 'proteins' | 'veggies' | 'other' | 'Other'
    updated_at: string
}

export type PantryItemInput = {
    market_price?: string | null
    item_name: string
    status: PantryItemData['status']
    quantity: number
    unit: string
    price: number
    currency?: string
}

export type MarketPriceInput = {
    item_name: string
    category: MarketPriceData['category']
    price: number
    unit: string
    quantity: number
}

export async function getCsrfToken() {
    const response = await djangoApi.get<{ csrfToken: string }>('/csrf/')
    return response.data.csrfToken
}

export async function getProfile() {
    const response = await djangoApi.get<ProfileData>('/profile/')
    return response.data
}

export async function patchProfile(data: FormData | Partial<Pick<
    ProfileData,
    'full_name' | 'diet_goal' | 'budget_period' | 'budget_price' | 'currency' | 'allergies' | 'favorite_foods'
>>) {
    const response = await djangoApi.patch<ProfileData>('/profile/', data)
    return response.data
}

export async function logout() {
    const response = await fetch('/api/auth/logout', { method: 'POST' })
    if (!response.ok) throw new Error('Could not sign out.')
}

export async function getShoppingList() {
    const response = await djangoApi.get<ShoppingListItemData[]>('/shopping-list/')
    return response.data
}

export async function syncShoppingList(items: ShoppingListSyncItem[]) {
    const response = await djangoApi.post<ShoppingListItemData[]>('/shopping-list/sync/', { items })
    return response.data
}

export async function getPantryItems() {
    const response = await djangoApi.get<PantryItemData[]>('/pantry/')
    return response.data
}

export async function createPantryItem(data: PantryItemInput) {
    const response = await djangoApi.post<PantryItemData>('/pantry/', data)
    return response.data
}

export async function patchPantryItem(id: string, data: Partial<PantryItemInput>) {
    const response = await djangoApi.patch<PantryItemData>(`/pantry/${id}/`, data)
    return response.data
}

export async function deletePantryItem(id: string) {
    await djangoApi.delete(`/pantry/${id}/`)
}

export async function checkOffShoppingItem(id: string) {
    const response = await djangoApi.post<{ shopping_item: ShoppingListItemData; pantry_item: PantryItemData }>(`/shopping-list/${id}/check-off/`)
    return response.data
}

export async function restockPantryItem(id: string) {
    const response = await djangoApi.post<ShoppingListItemData>(`/pantry/${id}/restock/`)
    return response.data
}

export async function getMarketPrices(params: { search?: string; category?: string } = {}) {
    const response = await djangoApi.get<MarketPriceData[]>('/market-prices/', { params })
    return response.data
}

export async function createMarketPrice(data: MarketPriceInput) {
    const response = await djangoApi.post<MarketPriceData>('/market-prices/', data)
    return response.data
}

export async function patchMarketPrice(id: string, data: Partial<MarketPriceInput>) {
    const response = await djangoApi.patch<MarketPriceData>(`/market-prices/${id}/`, data)
    return response.data
}

export function getApiErrorMessage(error: unknown, fallback: string) {
    if (axios.isAxiosError<Record<string, unknown>>(error)) {
        const data = error.response?.data
        if (data && typeof data.detail === 'string') return data.detail
        if (data && typeof data.avatar === 'string') return data.avatar
        if (data && Array.isArray(data.avatar) && typeof data.avatar[0] === 'string') return data.avatar[0]
    }
    return fallback
}

djangoApi.interceptors.request.use(async (config) => {
    if (!['GET', 'HEAD', 'OPTIONS'].includes(config.method?.toUpperCase() ?? '')) {
        config.headers.set('X-CSRFToken', await getCsrfToken())
    }
    return config
})

// Track an in-progress refresh so simultaneous 401 responses share one refresh request.
type RetryableRequest = InternalAxiosRequestConfig & { _retried?: boolean }
let refreshPromise: Promise<unknown> | null = null

// Start a refresh once and reuse that promise while another refresh is already running.
function refreshSession() {
    refreshPromise ??= djangoApi.post('/auth/token/refresh/').finally(() => {
        refreshPromise = null
    })
    return refreshPromise
}

// Inspect every Django response; successful responses pass through unchanged.
djangoApi.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
        // Stop immediately unless Django returned 401 for an expired or invalid session.
        if (error.response?.status !== 401) return Promise.reject(error)

        // Preserve the original request so it can be replayed after a successful refresh.
        const originalRequest = error.config as RetryableRequest | undefined

        // Auth and refresh requests must not trigger another refresh attempt.
        const requestUrl = originalRequest?.url ?? ''
        if (
            !originalRequest ||
            originalRequest._retried ||
            requestUrl.includes('/auth/login') ||
            requestUrl.includes('/auth/logout') ||
            requestUrl.includes('/auth/token/refresh')
        ) {
            return Promise.reject(error)
        }

        // Mark this request before retrying so a second 401 cannot create a retry loop.
        originalRequest._retried = true

        try {
            // Refresh the access cookie before replaying the original protected request.
            await refreshSession()
            return djangoApi(originalRequest)
        } catch (refreshError) {
            // A failed refresh means the session is no longer usable; send the browser to login.
            if (typeof window !== 'undefined') window.location.assign('/login')
            return Promise.reject(refreshError)
        }
    }
)
