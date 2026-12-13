import { useState, useEffect, useCallback, useMemo } from 'react';
import { apiRequest } from '../api/client';

const ENTRIES_KEY = 'streak_diary_entries';
const TAGS_KEY = 'streak_diary_tags';

const DEFAULT_TAGS = [
    { id: 'tag-study', name: 'Навчання', color: '#5450e4' },
    { id: 'tag-sport', name: 'Спорт', color: '#10b981' },
    { id: 'tag-rest', name: 'Відпочинок', color: '#f97316' },
    { id: 'tag-mood', name: 'Настрій', color: '#ec4899' },
];

export function moodToGrayColor(mood) {
    const val = Math.round((mood / 100) * 235 + 20);
    return `rgb(${val}, ${val}, ${val})`;
}

export function formatDateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

/**
 * За правилами Streak Diary: заповнювати або редагувати можна лише
 * поточний день або вчорашній. Пропущені старі дні заповнити заднім числом не можна.
 */
export function canEditDate(dateKey) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);

    const todayKey = formatDateKey(today);
    const yesterdayKey = formatDateKey(yesterday);

    return dateKey === todayKey || dateKey === yesterdayKey;
}

function calculateStreak(entries) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const cursor = new Date(today);
    const todayKey = formatDateKey(cursor);

    // Якщо сьогодні ще не заповнено, перевіряємо чи є запис за вчора
    if (!entries[todayKey]) {
        cursor.setDate(cursor.getDate() - 1);
    }

    let streak = 0;
    while (entries[formatDateKey(cursor)]) {
        streak += 1;
        cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
}

function loadLocalEntries(userId) {
    if (!userId) return {};
    try {
        const raw = localStorage.getItem(`${ENTRIES_KEY}_${userId}`);
        return raw ? JSON.parse(raw) : {};
    } catch {
        return {};
    }
}

function loadLocalTags(userId) {
    if (!userId) return DEFAULT_TAGS;
    try {
        const raw = localStorage.getItem(`${TAGS_KEY}_${userId}`);
        return raw ? JSON.parse(raw) : DEFAULT_TAGS;
    } catch {
        return DEFAULT_TAGS;
    }
}

export function useDiary(userId = null) {
    const [entries, setEntries] = useState(() => loadLocalEntries(userId));
    const [tags, setTags] = useState(() => loadLocalTags(userId));
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const fetchEntries = useCallback(async () => {
        if (!userId) {
            setEntries({});
            return;
        }
        setLoading(true);
        setError(null);
        try {
            const data = await apiRequest(
                '/diary/entries',
                { method: 'GET' },
                () => loadLocalEntries(userId),
            );
            setEntries(data);
        } catch (err) {
            setError(err.message || 'Не вдалося завантажити записи');
        } finally {
            setLoading(false);
        }
    }, [userId]);

    useEffect(() => {
        let cancelled = false;
        if (!userId) {
            Promise.resolve().then(() => {
                if (!cancelled) {
                    setEntries({});
                    setTags(DEFAULT_TAGS);
                }
            });
            return () => {
                cancelled = true;
            };
        }

        apiRequest('/diary/entries', { method: 'GET' }, () => loadLocalEntries(userId))
            .then((data) => {
                if (!cancelled) setEntries(data);
            })
            .catch((err) => {
                if (!cancelled) setError(err.message || 'Не вдалося завантажити записи');
            });

        apiRequest('/diary/tags', { method: 'GET' }, () => [])
            .then((serverTags) => {
                if (!cancelled && Array.isArray(serverTags) && serverTags.length > 0) {
                    setTags([...DEFAULT_TAGS, ...serverTags]);
                } else if (!cancelled) {
                    setTags(loadLocalTags(userId));
                }
            })
            .catch(() => {});

        return () => {
            cancelled = true;
        };
    }, [userId]);

    const saveEntry = useCallback(async (dateKey, payload) => {
        if (!canEditDate(dateKey)) {
            throw new Error('Редагувати можна лише поточний або вчорашній день');
        }

        setLoading(true);
        setError(null);
        try {
            const entry = {
                dateKey,
                note: payload.note || '',
                mood: typeof payload.mood === 'number' ? payload.mood : 50,
                tagIds: payload.tagIds || [],
                isPublic: Boolean(payload.isPublic),
                updatedAt: new Date().toISOString(),
            };

            const saved = await apiRequest(
                '/diary/entries',
                {
                    method: 'POST',
                    body: JSON.stringify(entry),
                },
                () => entry,
            );

            setEntries((prev) => {
                const next = { ...prev, [dateKey]: saved };
                if (userId) localStorage.setItem(`${ENTRIES_KEY}_${userId}`, JSON.stringify(next));
                return next;
            });

            return saved;
        } catch (err) {
            setError(err.message || 'Помилка збереження запису');
            throw err;
        } finally {
            setLoading(false);
        }
    }, [userId]);

    const addTag = useCallback(async ({ name, color }) => {
        const trimmed = name.trim();
        if (!trimmed) return null;

        const newTag = {
            id: `tag-${Date.now()}`,
            name: trimmed,
            color: color || '#5450e4',
        };

        const savedTag = await apiRequest(
            '/diary/tags',
            {
                method: 'POST',
                body: JSON.stringify(newTag),
            },
            () => newTag,
        );

        setTags((prev) => {
            const next = [...prev, savedTag];
            if (userId) localStorage.setItem(`${TAGS_KEY}_${userId}`, JSON.stringify(next));
            return next;
        });

        return savedTag;
    }, [userId]);

    const streak = useMemo(() => calculateStreak(entries), [entries]);
    const totalEntries = useMemo(() => Object.keys(entries).length, [entries]);

    return {
        entries,
        tags,
        streak,
        totalEntries,
        loading,
        error,
        fetchEntries,
        saveEntry,
        addTag,
    };
}
