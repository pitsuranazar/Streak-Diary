const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const TOKEN_KEY = 'streak_diary_token';

export function getAuthToken() {
    return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token) {
    if (token) {
        localStorage.setItem(TOKEN_KEY, token);
    } else {
        localStorage.removeItem(TOKEN_KEY);
    }
}

/**
 * Універсальна обгортка над fetch для роботи з REST API.
 * Якщо сервер недоступний (наприклад, до реалізації бекенду в Лаб. №7),
 * викликається функція fallback для локального збереження/читання даних.
 */
export async function apiRequest(endpoint, options = {}, fallback = null) {
    const token = getAuthToken();
    const headers = {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
    };

    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            ...options,
            headers,
        });

        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            const httpError = new Error(errData.message || `HTTP error ${response.status}`);
            httpError.isHttpError = true;
            throw httpError;
        }

        return await response.json();
    } catch (error) {
        if (!error.isHttpError && typeof fallback === 'function') {
            return fallback();
        }
        throw error;
    }
}
