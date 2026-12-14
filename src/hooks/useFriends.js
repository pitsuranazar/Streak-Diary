import { useState, useEffect, useCallback, useMemo } from 'react';
import { apiRequest } from '../api/client';

export function useFriends(userId = null) {
    const [friends, setFriends] = useState([]);
    const [incomingRequests, setIncomingRequests] = useState([]);
    const [outgoingRequests, setOutgoingRequests] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [statusMessage, setStatusMessage] = useState('');

    const fetchFriends = useCallback(async () => {
        if (!userId) {
            setFriends([]);
            setIncomingRequests([]);
            setOutgoingRequests([]);
            return;
        }
        setLoading(true);
        setError(null);
        try {
            const data = await apiRequest(
                '/friends',
                { method: 'GET' },
                () => ({ friends: [], incomingRequests: [], outgoingRequests: [] }),
            );
            setFriends(data.friends || []);
            setIncomingRequests(data.incomingRequests || []);
            setOutgoingRequests(data.outgoingRequests || []);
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
                if (!cancelled) {
                    setFriends([]);
                    setIncomingRequests([]);
                    setOutgoingRequests([]);
                }
            });
            return () => {
                cancelled = true;
            };
        }

        apiRequest('/friends', { method: 'GET' }, () => ({
            friends: [],
            incomingRequests: [],
            outgoingRequests: [],
        }))
            .then((data) => {
                if (!cancelled) {
                    setFriends(data.friends || []);
                    setIncomingRequests(data.incomingRequests || []);
                    setOutgoingRequests(data.outgoingRequests || []);
                }
            })
            .catch((err) => {
                if (!cancelled) setError(err.message || 'Не вдалося завантажити список друзів');
            });

        return () => {
            cancelled = true;
        };
    }, [userId]);

    const sendFriendRequest = useCallback(async (query) => {
        const trimmed = query.trim();
        if (!trimmed) return null;

        setError(null);
        setStatusMessage('');
        try {
            const data = await apiRequest('/friends/request', {
                method: 'POST',
                body: JSON.stringify({ query: trimmed }),
            });

            if (data.status === 'accepted' && data.friend) {
                setFriends((prev) => [data.friend, ...prev]);
                setIncomingRequests((prev) => prev.filter((r) => r.fromUserId !== data.friend.id));
                setStatusMessage(`Ви та ${data.friend.name} тепер друзі!`);
            } else if (data.request) {
                setOutgoingRequests((prev) => [data.request, ...prev]);
                setStatusMessage(`Заявку надіслано користувачу ${data.request.name}`);
            }
            return data;
        } catch (err) {
            setError(err.message || 'Не вдалося надіслати заявку');
            return null;
        }
    }, []);

    const acceptRequest = useCallback(async (requestId) => {
        setError(null);
        setStatusMessage('');
        try {
            const data = await apiRequest(`/friends/requests/${requestId}/accept`, {
                method: 'POST',
            });
            setIncomingRequests((prev) => prev.filter((r) => r.id !== requestId));
            if (data.friend) {
                setFriends((prev) => [data.friend, ...prev]);
                setStatusMessage(`Ви прийняли заявку від ${data.friend.name}`);
            }
        } catch (err) {
            setError(err.message || 'Помилка прийняття заявки');
        }
    }, []);

    const declineRequest = useCallback(async (requestId) => {
        setError(null);
        try {
            await apiRequest(`/friends/requests/${requestId}/decline`, {
                method: 'POST',
            });
            setIncomingRequests((prev) => prev.filter((r) => r.id !== requestId));
        } catch (err) {
            setError(err.message || 'Помилка відхилення заявки');
        }
    }, []);

    const removeFriend = useCallback(async (friendId) => {
        setError(null);
        try {
            await apiRequest(`/friends/${friendId}`, { method: 'DELETE' });
            setFriends((prev) => prev.filter((f) => f.id !== friendId));
        } catch (err) {
            setError(err.message || 'Не вдалося видалити друга');
        }
    }, []);

    const filteredFriends = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return friends;
        return friends.filter((f) => f.name.toLowerCase().includes(q));
    }, [friends, searchQuery]);

    return {
        friends: filteredFriends,
        totalFriends: friends.length,
        incomingRequests,
        outgoingRequests,
        searchQuery,
        setSearchQuery,
        loading,
        error,
        statusMessage,
        fetchFriends,
        sendFriendRequest,
        acceptRequest,
        declineRequest,
        removeFriend,
    };
}
