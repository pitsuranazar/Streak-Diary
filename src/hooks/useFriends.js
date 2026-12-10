import { useState, useEffect, useCallback, useMemo } from 'react';
import { apiRequest } from '../api/client';

const FRIENDS_STORAGE_KEY = 'streak_diary_friends';

const INITIAL_FRIENDS = [
    { id: 'f-1', initial: 'F1', color: '#10b981', name: 'Friend 1', desc: 'Активний стрік • 12 днів' },
    { id: 'f-2', initial: 'F2', color: '#f97316', name: 'Friend 2', desc: 'Останній запис сьогодні • 5 днів' },
    { id: 'f-3', initial: 'F3', color: '#ec4899', name: 'Friend 3', desc: 'Стрік оновлено • 21 день' },
];

function loadLocalFriends() {
    try {
        const raw = localStorage.getItem(FRIENDS_STORAGE_KEY);
        return raw ? JSON.parse(raw) : INITIAL_FRIENDS;
    } catch {
        return INITIAL_FRIENDS;
    }
}

export function useFriends() {
    const [friends, setFriends] = useState(() => loadLocalFriends());
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const fetchFriends = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await apiRequest(
                '/friends',
                { method: 'GET' },
                () => loadLocalFriends(),
            );
            setFriends(data);
        } catch (err) {
            setError(err.message || 'Не вдалося завантажити список друзів');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        let cancelled = false;
        apiRequest('/friends', { method: 'GET' }, () => loadLocalFriends())
            .then((data) => {
                if (!cancelled) setFriends(data);
            })
            .catch((err) => {
                if (!cancelled) setError(err.message || 'Не вдалося завантажити список друзів');
            });
        return () => {
            cancelled = true;
        };
    }, []);

    const addFriend = useCallback(async (name) => {
        const trimmed = name.trim();
        if (!trimmed) return null;

        const colors = ['#6366f1', '#10b981', '#f97316', '#ec4899', '#06b6d4'];
        const newFriend = {
            id: `f-${Date.now()}`,
            initial: trimmed.slice(0, 2).toUpperCase(),
            color: colors[Math.floor(Math.random() * colors.length)],
            name: trimmed,
            desc: 'Новий друг • 1 день',
        };

        const saved = await apiRequest(
            '/friends',
            {
                method: 'POST',
                body: JSON.stringify(newFriend),
            },
            () => newFriend,
        );

        setFriends((prev) => {
            const next = [saved, ...prev];
            localStorage.setItem(FRIENDS_STORAGE_KEY, JSON.stringify(next));
            return next;
        });

        return saved;
    }, []);

    const removeFriend = useCallback(async (friendId) => {
        await apiRequest(
            `/friends/${friendId}`,
            { method: 'DELETE' },
            () => ({ id: friendId }),
        );

        setFriends((prev) => {
            const next = prev.filter((f) => f.id !== friendId);
            localStorage.setItem(FRIENDS_STORAGE_KEY, JSON.stringify(next));
            return next;
        });
    }, []);

    const filteredFriends = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return friends;
        return friends.filter((f) => f.name.toLowerCase().includes(q));
    }, [friends, searchQuery]);

    return {
        friends: filteredFriends,
        totalFriends: friends.length,
        searchQuery,
        setSearchQuery,
        loading,
        error,
        fetchFriends,
        addFriend,
        removeFriend,
    };
}
