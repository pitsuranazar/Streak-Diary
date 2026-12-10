import { useState, useCallback } from 'react';
import { apiRequest, setAuthToken } from '../api/client';

const USER_STORAGE_KEY = 'streak_diary_user';

function loadStoredUser() {
    try {
        const raw = localStorage.getItem(USER_STORAGE_KEY);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

export function useAuth() {
    const [user, setUser] = useState(() => loadStoredUser());
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const isLoggedIn = Boolean(user);

    const login = useCallback(async ({ email, password }) => {
        setLoading(true);
        setError(null);
        try {
            const data = await apiRequest(
                '/auth/login',
                {
                    method: 'POST',
                    body: JSON.stringify({ email, password }),
                },
                () => {
                    const existing = loadStoredUser();
                    const nickname = existing?.nickname || email.split('@')[0] || 'user';
                    return {
                        token: 'local-demo-token',
                        user: {
                            id: existing?.id || Date.now(),
                            email,
                            nickname,
                            firstName: existing?.firstName || '',
                            lastName: existing?.lastName || '',
                            bio: existing?.bio || 'Веду свій щоденник звичок у Streak Diary',
                        },
                    };
                },
            );

            setAuthToken(data.token);
            localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(data.user));
            setUser(data.user);
            return data.user;
        } catch (err) {
            setError(err.message || 'Помилка входу');
            throw err;
        } finally {
            setLoading(false);
        }
    }, []);

    const register = useCallback(async ({ email, password, nickname, firstName = '', lastName = '' }) => {
        setLoading(true);
        setError(null);
        try {
            const data = await apiRequest(
                '/auth/register',
                {
                    method: 'POST',
                    body: JSON.stringify({ email, password, nickname, firstName, lastName }),
                },
                () => ({
                    token: 'local-demo-token',
                    user: {
                        id: Date.now(),
                        email,
                        nickname: nickname || email.split('@')[0],
                        firstName,
                        lastName,
                        bio: 'Новий користувач Streak Diary',
                    },
                }),
            );

            setAuthToken(data.token);
            localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(data.user));
            setUser(data.user);
            return data.user;
        } catch (err) {
            setError(err.message || 'Помилка реєстрації');
            throw err;
        } finally {
            setLoading(false);
        }
    }, []);

    const updateProfile = useCallback(async (updates) => {
        setLoading(true);
        setError(null);
        try {
            const updatedUser = await apiRequest(
                '/users/me',
                {
                    method: 'PUT',
                    body: JSON.stringify(updates),
                },
                () => {
                    const current = loadStoredUser() || {};
                    return { ...current, ...updates };
                },
            );

            localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(updatedUser));
            setUser(updatedUser);
            return updatedUser;
        } catch (err) {
            setError(err.message || 'Помилка оновлення профілю');
            throw err;
        } finally {
            setLoading(false);
        }
    }, []);

    const logout = useCallback(() => {
        setAuthToken(null);
        localStorage.removeItem(USER_STORAGE_KEY);
        setUser(null);
        setError(null);
    }, []);

    return {
        user,
        isLoggedIn,
        loading,
        error,
        login,
        register,
        updateProfile,
        logout,
    };
}
