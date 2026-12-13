import { useState, useEffect, useCallback, useMemo } from 'react';
import { apiRequest } from '../api/client';

const FRIENDS_STORAGE_KEY = 'streak_diary_friends';

function loadLocalFriends(userId) {
    if (!userId) return [];
    try {
        const raw = localStorage.getItem(`${FRIENDS_STORAGE_KEY}_${userId}`);
        return raw ? JSON.parse(raw) : [];
    } catch {
        return [];
    }
}

export function useFriends(userId = null) {
    const [friends, setFriends] = useState(() => loadLocalFriends(userId));
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const fetchFriends = useCallback(async () => {
        if (!userId) {
            setFriends([]);
            return;
        }
        setLoading(true);
        setError(null);
        try {
            const data = await apiRequest(
                '/friends',
                { method: 'GET' },
                () => loadLocalFriends(userId),
            );
            setFriends(data);
        } catch (err) {
            setError(err.message || 'Не вдалося завантажити список друзів');
        } finally {
            setLoading(false);
        }
    }, [userId]);

    useEffect(() => {
        let cancelled = false;
        if (!userId) {
            Promise.resolve().then(() => {
                if (!cancelled) setFriends([]);
            });
            return () => {
                cancelled = true;
            };
        }

        apiRequest('/friends', { method: 'GET' }, () => loadLocalFriends(userId))
            .then((data) => {
                if (!cancelled) setFriends(data);
            })
            .catch((err) => {
                if (!cancelled) setError(err.message || 'Не вдалося завантажити список друзів');
            });
        return () => {
            cancelled = true;
        };
    }, [userId]);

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
            if (userId) localStorage.setItem(`${FRIENDS_STORAGE_KEY}_${userId}`, JSON.stringify(next));
            return next;
        });

        return saved;
    }, [userId]);

    const removeFriend = useCallback(async (friendId) => {
        await apiRequest(
            `/friends/${friendId}`,
            { method: 'DELETE' },
            () => ({ id: friendId }),
        );

        setFriends((prev) => {
            const next = prev.filter((f) => f.id !== friendId);
            if (userId) localStorage.setItem(`${FRIENDS_STORAGE_KEY}_${userId}`, JSON.stringify(next));
            return next;
        });
    }, [userId]);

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
