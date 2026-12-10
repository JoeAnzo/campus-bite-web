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
    // Send JSON by default for Django REST endpoints.
    headers: {
        'Content-Type': 'application/json'
    }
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

