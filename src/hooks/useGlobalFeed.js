import { useState, useEffect, useCallback, useMemo } from 'react';
import { apiRequest } from '../api/client';

const FEED_STORAGE_KEY = 'streak_diary_global_feed';

const INITIAL_POSTS = [
    {
        id: 'post-1',
        initial: 'U1',
        color: '#6366f1',
        author: 'User 1',
        text: 'Виконано щоденну ціль та продовжено серію!',
        time: '10:00',
        createdAt: Date.now() - 3600000 * 4,
        likes: 5,
        likedByMe: false,
    },
    {
        id: 'post-2',
        initial: 'U2',
        color: '#10b981',
        author: 'User 2',
        text: 'Новий запис у календарі — день оцінено на максимум.',
        time: '11:30',
        createdAt: Date.now() - 3600000 * 3,
        likes: 3,
        likedByMe: false,
    },
    {
        id: 'post-3',
        initial: 'U3',
        color: '#f97316',
        author: 'User 3',
        text: 'Серія звичок продовжена без пропусків.',
        time: '14:15',
        createdAt: Date.now() - 3600000 * 2,
        likes: 7,
        likedByMe: false,
    },
    {
        id: 'post-4',
        initial: 'U4',
        color: '#ec4899',
        author: 'User 4',
        text: 'Відмітка активності за сьогодні.',
        time: '18:45',
        createdAt: Date.now() - 3600000,
        likes: 2,
        likedByMe: false,
    },
];

function loadLocalFeed() {
    try {
        const raw = localStorage.getItem(FEED_STORAGE_KEY);
        return raw ? JSON.parse(raw) : INITIAL_POSTS;
    } catch {
        return INITIAL_POSTS;
    }
}

export function useGlobalFeed() {
    const [posts, setPosts] = useState(() => loadLocalFeed());
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const fetchPosts = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await apiRequest(
                '/feed',
                { method: 'GET' },
                () => loadLocalFeed(),
            );
            setPosts(data);
        } catch (err) {
            setError(err.message || 'Не вдалося завантажити стрічку');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        let cancelled = false;
        apiRequest('/feed', { method: 'GET' }, () => loadLocalFeed())
            .then((data) => {
                if (!cancelled) setPosts(data);
            })
            .catch((err) => {
                if (!cancelled) setError(err.message || 'Не вдалося завантажити стрічку');
            });
        return () => {
            cancelled = true;
        };
    }, []);

    const addPost = useCallback(async ({ author, text }) => {
        const now = new Date();
        const time = now.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
        const initial = (author || 'U').slice(0, 2).toUpperCase();

        const newPost = {
            id: `post-${Date.now()}`,
            initial,
            color: '#5450e4',
            author: author || 'Користувач',
            text,
            time,
            createdAt: Date.now(),
            likes: 0,
            likedByMe: false,
        };

        const saved = await apiRequest(
            '/feed',
            {
                method: 'POST',
                body: JSON.stringify(newPost),
            },
            () => newPost,
        );

        setPosts((prev) => {
            const next = [saved, ...prev];
            localStorage.setItem(FEED_STORAGE_KEY, JSON.stringify(next));
            return next;
        });

        return saved;
    }, []);

    const toggleLike = useCallback(async (postId) => {
        await apiRequest(
            `/feed/${postId}/like`,
            { method: 'POST' },
            () => ({ id: postId }),
        );

        setPosts((prev) => {
            const next = prev.map((post) => {
                if (post.id !== postId) return post;
                const likedByMe = !post.likedByMe;
                return {
                    ...post,
                    likedByMe,
                    likes: likedByMe ? post.likes + 1 : Math.max(0, post.likes - 1),
                };
            });
            localStorage.setItem(FEED_STORAGE_KEY, JSON.stringify(next));
            return next;
        });
    }, []);

    // Сортування: спершу за кількістю вподобайок, потім за часом публікації
    const sortedPosts = useMemo(() => {
        return [...posts].sort((a, b) => {
            if (b.likes !== a.likes) return b.likes - a.likes;
            return (b.createdAt || 0) - (a.createdAt || 0);
        });
    }, [posts]);

    return {
        posts: sortedPosts,
        loading,
        error,
        fetchPosts,
        addPost,
        toggleLike,
    };
}
