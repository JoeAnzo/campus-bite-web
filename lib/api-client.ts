import axios from 'axios'

export const apiClient = axios.create({
    baseURL:'/api',
    timeout:10000,
    headers:{'Content-Type':'application/json'},
    withCredentials:true,
})


apiClient.interceptors.response.use(
    (response) => response,
    async (error) => {
        if (error.response?.status === 401) {
            await apiClient.post('/auth/refresh/')
        }
        return Promise.reject(error)
    }
)