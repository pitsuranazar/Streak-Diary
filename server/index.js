import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { readDb, writeDb } from './storage.js';
import { authMiddleware, adminMiddleware, signToken, JWT_SECRET } from './middleware/auth.js';

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

function sanitizeUser(user) {
    return {
        id: user.id,
        email: user.email,
        nickname: user.nickname,
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        bio: user.bio || '',
        role: user.role || 'user',
    };
}

// Автоматичне створення вбудованого адмін-акаунту Суперназар
async function ensureAdminUser() {
    const db = readDb();
    const adminEmail = 'supernazar@streak.local';
    const exists = db.users.find((u) => u.email.toLowerCase() === adminEmail);
    if (!exists) {
        const passwordHash = await bcrypt.hash('SuperNazar2026!', 10);
        db.users.push({
            id: 'admin-supernazar',
            email: adminEmail,
            nickname: 'Суперназар',
            firstName: 'Назар',
            lastName: 'Адмін',
            bio: 'Головний адміністратор Streak Diary',
            role: 'admin',
            passwordHash,
        });
        writeDb(db);
    }
}
ensureAdminUser();

// Health check
app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'Streak Diary API', timestamp: new Date().toISOString() });
});

// ========================
// AUTH ENDPOINTS
// ========================
app.post('/api/auth/register', async (req, res) => {
    const { email, password, nickname, firstName = '', lastName = '' } = req.body || {};

    if (!email || !password) {
        return res.status(400).json({ message: 'Email та пароль є обов’язковими' });
    }

    const db = readDb();
    const exists = db.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (exists) {
        return res.status(409).json({ message: 'Користувач із таким email вже існує' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const newUser = {
        id: String(Date.now()),
        email,
        nickname: nickname || email.split('@')[0],
        firstName,
        lastName,
        bio: 'Новий користувач Streak Diary',
        passwordHash,
    };

    db.users.push(newUser);
    writeDb(db);

    const token = signToken(newUser);
    return res.status(201).json({ token, user: sanitizeUser(newUser) });
});

app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body || {};
    if (!email || !password) {
        return res.status(400).json({ message: 'Введіть email та пароль' });
    }

    const db = readDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (!user) {
        return res.status(401).json({ message: 'Невірний email або пароль' });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
        return res.status(401).json({ message: 'Невірний email або пароль' });
    }

    const token = signToken(user);
    return res.json({ token, user: sanitizeUser(user) });
});

app.put('/api/users/me', authMiddleware, (req, res) => {
    const { nickname, firstName, lastName, bio } = req.body || {};
    const db = readDb();
    const user = db.users.find((u) => u.id === req.user.id);
    if (!user) {
        return res.status(404).json({ message: 'Користувача не знайдено' });
    }

    if (typeof nickname === 'string' && nickname.trim()) user.nickname = nickname.trim();
    if (typeof firstName === 'string') user.firstName = firstName.trim();
    if (typeof lastName === 'string') user.lastName = lastName.trim();
    if (typeof bio === 'string') user.bio = bio.trim();

    writeDb(db);
    return res.json(sanitizeUser(user));
});

// ========================
// DIARY ENTRIES & TAGS
// ========================
app.get('/api/diary/entries', authMiddleware, (req, res) => {
    const db = readDb();
    const userEntries = db.entries[req.user.id] || {};
    return res.json(userEntries);
});

app.post('/api/diary/entries', authMiddleware, (req, res) => {
    const { dateKey, note = '', mood = 50, tagIds = [], isPublic = false } = req.body || {};
    if (!dateKey) {
        return res.status(400).json({ message: 'Не вказано дату запису (dateKey)' });
    }

    const db = readDb();
    if (!db.entries[req.user.id]) {
        db.entries[req.user.id] = {};
    }

    const existing = db.entries[req.user.id][dateKey];
    const now = new Date();
    const saved = {
        dateKey,
        note,
        mood,
        tagIds,
        isPublic: Boolean(isPublic),
        likes: existing?.likes || 0,
        likedBy: Array.isArray(existing?.likedBy) ? existing.likedBy : [],
        time: existing?.time || now.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' }),
        createdAt: existing?.createdAt || Date.now(),
        updatedAt: now.toISOString(),
    };

    db.entries[req.user.id][dateKey] = saved;
    writeDb(db);
    return res.status(201).json(saved);
});

app.get('/api/diary/tags', authMiddleware, (req, res) => {
    const db = readDb();
    return res.json(db.tags[req.user.id] || []);
});

app.post('/api/diary/tags', authMiddleware, (req, res) => {
    const { name, color = '#5450e4' } = req.body || {};
    if (!name || !name.trim()) {
        return res.status(400).json({ message: 'Назва тегу обов’язкова' });
    }

    const db = readDb();
    if (!db.tags[req.user.id]) {
        db.tags[req.user.id] = [];
    }

    const newTag = {
        id: `tag-${Date.now()}`,
        name: name.trim(),
        color,
    };

    db.tags[req.user.id].push(newTag);
    writeDb(db);
    return res.status(201).json(newTag);
});

// ========================
// GLOBAL FEED
// ========================
function getOptionalUserId(req) {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (!token) return null;
    try {
        return jwt.verify(token, JWT_SECRET).id;
    } catch {
        return null;
    }
}

const SERVER_DEFAULT_TAGS = [
    { id: 'tag-study', name: 'Навчання', color: '#5450e4' },
    { id: 'tag-sport', name: 'Спорт', color: '#10b981' },
    { id: 'tag-rest', name: 'Відпочинок', color: '#f97316' },
    { id: 'tag-mood', name: 'Настрій', color: '#ec4899' },
];

app.get('/api/feed', (req, res) => {
    const db = readDb();
    const userId = getOptionalUserId(req);

    // 1. Збираємо всі публічні записи напряму з акаунтів (єдине джерело істини, без дублів!)
    const entryPosts = [];
    for (const [uid, userEntries] of Object.entries(db.entries || {})) {
        const owner = db.users.find((u) => u.id === uid);
        const authorName = owner?.nickname || owner?.email?.split('@')[0] || 'Користувач';
        const userTags = [...SERVER_DEFAULT_TAGS, ...(db.tags?.[uid] || [])];
        const tagsMap = Object.fromEntries(userTags.map((t) => [t.id, t]));

        for (const [dateKey, entry] of Object.entries(userEntries || {})) {
            if (!entry?.isPublic) continue;
            const likedBy = Array.isArray(entry.likedBy) ? entry.likedBy : [];
            const resolvedTags = (entry.tagIds || []).map((tid) => tagsMap[tid]).filter(Boolean);

            entryPosts.push({
                id: `entry:${uid}:${dateKey}`,
                dateKey,
                initial: authorName.slice(0, 2).toUpperCase(),
                color: '#5450e4',
                author: authorName,
                text: entry.note || 'Запис дня без тексту',
                mood: typeof entry.mood === 'number' ? entry.mood : null,
                tags: resolvedTags,
                time: entry.time || dateKey,
                createdAt: entry.createdAt || new Date(entry.updatedAt || Date.now()).getTime(),
                likes: entry.likes || 0,
                likedByMe: Boolean(userId && likedBy.includes(userId)),
            });
        }
    }

    // 2. Стартові/загальні пости з db.feed (якщо є)
    const staticPosts = (db.feed || []).map((p) => {
        const likedBy = Array.isArray(p.likedBy) ? p.likedBy : [];
        return {
            id: p.id,
            dateKey: p.dateKey || null,
            initial: p.initial,
            color: p.color,
            author: p.author,
            text: p.text,
            mood: typeof p.mood === 'number' ? p.mood : null,
            tags: p.tags || [],
            time: p.time,
            createdAt: p.createdAt,
            likes: p.likes,
            likedByMe: Boolean(userId && likedBy.includes(userId)),
        };
    });

    return res.json([...entryPosts, ...staticPosts]);
});

app.post('/api/feed', authMiddleware, (req, res) => {
    const { author, text } = req.body || {};
    if (!text || !text.trim()) {
        return res.status(400).json({ message: 'Текст публікації не може бути порожнім' });
    }

    const now = new Date();
    const authorName = author || req.user.nickname || 'Користувач';
    const newPost = {
        id: `post-${Date.now()}`,
        initial: authorName.slice(0, 2).toUpperCase(),
        color: '#5450e4',
        author: authorName,
        text: text.trim(),
        time: now.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' }),
        createdAt: Date.now(),
        likes: 0,
        likedBy: [],
    };

    const db = readDb();
    db.feed.unshift(newPost);
    writeDb(db);
    return res.status(201).json({ ...newPost, likedByMe: false });
});

app.post('/api/feed/:id/like', authMiddleware, (req, res) => {
    const { id } = req.params;
    const userId = req.user.id;
    const db = readDb();

    // Якщо це публічний запис щоденника (entry:<uid>:<dateKey>)
    if (id.startsWith('entry:')) {
        const [, ownerId, dateKey] = id.split(':');
        const entry = db.entries?.[ownerId]?.[dateKey];
        if (!entry || !entry.isPublic) {
            return res.status(404).json({ message: 'Історію не знайдено' });
        }
        if (!Array.isArray(entry.likedBy)) entry.likedBy = [];
        const alreadyLiked = entry.likedBy.includes(userId);
        if (alreadyLiked) {
            entry.likedBy = entry.likedBy.filter((uid) => uid !== userId);
            entry.likes = Math.max(0, (entry.likes || 0) - 1);
        } else {
            entry.likedBy.push(userId);
            entry.likes = (entry.likes || 0) + 1;
        }
        writeDb(db);
        return res.json({ id, likes: entry.likes, likedByMe: !alreadyLiked });
    }

    // Інакше шукаємо у db.feed
    const post = db.feed.find((p) => p.id === id);
    if (!post) {
        return res.status(404).json({ message: 'Публікацію не знайдено' });
    }

    if (!Array.isArray(post.likedBy)) post.likedBy = [];
    const alreadyLiked = post.likedBy.includes(userId);
    if (alreadyLiked) {
        post.likedBy = post.likedBy.filter((uid) => uid !== userId);
        post.likes = Math.max(0, post.likes - 1);
    } else {
        post.likedBy.push(userId);
        post.likes += 1;
    }

    writeDb(db);
    return res.json({ id: post.id, likes: post.likes, likedByMe: !alreadyLiked });
});

// ========================
// FRIENDS & REQUESTS (MUTUAL + REAL STREAK)
// ========================
function formatDateKeyServer(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function calculateUserStreak(userEntries = {}) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const cursor = new Date(today);
    if (!userEntries[formatDateKeyServer(cursor)]) {
        cursor.setDate(cursor.getDate() - 1);
    }
    let streak = 0;
    while (userEntries[formatDateKeyServer(cursor)]) {
        streak += 1;
        cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
}

function ensureFriendCollections(db) {
    if (!Array.isArray(db.friendships)) db.friendships = [];
    if (!Array.isArray(db.friendRequests)) db.friendRequests = [];
}

function buildFriendCard(user, db) {
    const streak = calculateUserStreak(db.entries[user.id] || {});
    const displayName = user.nickname || user.email.split('@')[0];
    return {
        id: user.id,
        initial: displayName.slice(0, 2).toUpperCase(),
        color: '#6366f1',
        name: displayName,
        email: user.email,
        streak,
        desc: `🔥 Серія: ${streak} дн.`,
    };
}

app.get('/api/friends', authMiddleware, (req, res) => {
    const db = readDb();
    ensureFriendCollections(db);

    const myId = req.user.id;
    const friendIds = db.friendships
        .filter((pair) => pair.includes(myId))
        .map((pair) => (pair[0] === myId ? pair[1] : pair[0]));

    const friends = friendIds
        .map((fid) => db.users.find((u) => u.id === fid))
        .filter(Boolean)
        .map((u) => buildFriendCard(u, db));

    const incomingRequests = db.friendRequests
        .filter((r) => r.toUserId === myId && r.status === 'pending')
        .map((r) => {
            const fromUser = db.users.find((u) => u.id === r.fromUserId);
            if (!fromUser) return null;
            return {
                id: r.id,
                fromUserId: fromUser.id,
                name: fromUser.nickname || fromUser.email.split('@')[0],
                initial: (fromUser.nickname || fromUser.email).slice(0, 2).toUpperCase(),
                streak: calculateUserStreak(db.entries[fromUser.id] || {}),
            };
        })
        .filter(Boolean);

    const outgoingRequests = db.friendRequests
        .filter((r) => r.fromUserId === myId && r.status === 'pending')
        .map((r) => {
            const toUser = db.users.find((u) => u.id === r.toUserId);
            if (!toUser) return null;
            return {
                id: r.id,
                toUserId: toUser.id,
                name: toUser.nickname || toUser.email.split('@')[0],
            };
        })
        .filter(Boolean);

    return res.json({ friends, incomingRequests, outgoingRequests });
});

app.post('/api/friends/request', authMiddleware, (req, res) => {
    const { query } = req.body || {};
    const trimmed = (query || '').trim().toLowerCase();
    if (!trimmed) {
        return res.status(400).json({ message: 'Вкажіть нікнейм або email користувача' });
    }

    const db = readDb();
    ensureFriendCollections(db);
    const myId = req.user.id;

    const target = db.users.find(
        (u) =>
            (u.nickname && u.nickname.toLowerCase() === trimmed) ||
            (u.email && u.email.toLowerCase() === trimmed),
    );

    if (!target) {
        return res.status(404).json({ message: 'Користувача з таким нікнеймом або email не знайдено' });
    }
    if (target.id === myId) {
        return res.status(400).json({ message: 'Не можна додати самого себе в друзі' });
    }

    const alreadyFriends = db.friendships.some(
        (pair) => pair.includes(myId) && pair.includes(target.id),
    );
    if (alreadyFriends) {
        return res.status(409).json({ message: 'Ви вже друзі з цим користувачем' });
    }

    // Якщо інший користувач вже надіслав нам заявку — автоматично приймаємо!
    const reverseReq = db.friendRequests.find(
        (r) => r.fromUserId === target.id && r.toUserId === myId && r.status === 'pending',
    );
    if (reverseReq) {
        reverseReq.status = 'accepted';
        db.friendships.push([myId, target.id]);
        writeDb(db);
        return res.status(201).json({ status: 'accepted', friend: buildFriendCard(target, db) });
    }

    const alreadySent = db.friendRequests.find(
        (r) => r.fromUserId === myId && r.toUserId === target.id && r.status === 'pending',
    );
    if (alreadySent) {
        return res.status(409).json({ message: 'Заявку цьому користувачу вже надіслано' });
    }

    const newReq = {
        id: `req-${Date.now()}`,
        fromUserId: myId,
        toUserId: target.id,
        status: 'pending',
        createdAt: new Date().toISOString(),
    };
    db.friendRequests.push(newReq);
    writeDb(db);

    return res.status(201).json({
        status: 'pending',
        request: {
            id: newReq.id,
            toUserId: target.id,
            name: target.nickname || target.email.split('@')[0],
        },
    });
});

app.post('/api/friends/requests/:id/accept', authMiddleware, (req, res) => {
    const { id } = req.params;
    const db = readDb();
    ensureFriendCollections(db);

    const request = db.friendRequests.find(
        (r) => r.id === id && r.toUserId === req.user.id && r.status === 'pending',
    );
    if (!request) {
        return res.status(404).json({ message: 'Заявку не знайдено' });
    }

    request.status = 'accepted';
    const alreadyFriends = db.friendships.some(
        (pair) => pair.includes(request.fromUserId) && pair.includes(request.toUserId),
    );
    if (!alreadyFriends) {
        db.friendships.push([request.fromUserId, request.toUserId]);
    }
    writeDb(db);

    const friendUser = db.users.find((u) => u.id === request.fromUserId);
    return res.json({
        accepted: id,
        friend: friendUser ? buildFriendCard(friendUser, db) : null,
    });
});

app.post('/api/friends/requests/:id/decline', authMiddleware, (req, res) => {
    const { id } = req.params;
    const db = readDb();
    ensureFriendCollections(db);

    const request = db.friendRequests.find(
        (r) => r.id === id && r.toUserId === req.user.id && r.status === 'pending',
    );
    if (!request) {
        return res.status(404).json({ message: 'Заявку не знайдено' });
    }

    request.status = 'declined';
    writeDb(db);
    return res.json({ declined: id });
});

app.delete('/api/friends/:id', authMiddleware, (req, res) => {
    const friendId = req.params.id;
    const myId = req.user.id;
    const db = readDb();
    ensureFriendCollections(db);

    db.friendships = db.friendships.filter(
        (pair) => !(pair.includes(myId) && pair.includes(friendId)),
    );
    writeDb(db);
    return res.json({ deleted: friendId });
});

// ========================
// ADMIN ENDPOINTS (SUPERNAZAR)
// ========================
app.get('/api/admin/users', authMiddleware, adminMiddleware, (_req, res) => {
    const db = readDb();
    return res.json(db.users.map(sanitizeUser));
});

app.put('/api/admin/users/:id', authMiddleware, adminMiddleware, (req, res) => {
    const { id } = req.params;
    const { nickname, firstName, lastName, bio, role } = req.body || {};
    const db = readDb();
    const user = db.users.find((u) => u.id === id);
    if (!user) {
        return res.status(404).json({ message: 'Користувача не знайдено' });
    }

    if (typeof nickname === 'string' && nickname.trim()) user.nickname = nickname.trim();
    if (typeof firstName === 'string') user.firstName = firstName.trim();
    if (typeof lastName === 'string') user.lastName = lastName.trim();
    if (typeof bio === 'string') user.bio = bio.trim();
    if (role === 'admin' || role === 'user') user.role = role;

    writeDb(db);
    return res.json(sanitizeUser(user));
});

app.delete('/api/admin/users/:id', authMiddleware, adminMiddleware, (req, res) => {
    const { id } = req.params;
    if (id === req.user.id) {
        return res.status(400).json({ message: 'Не можна видалити власний акаунт адміністратора' });
    }

    const db = readDb();
    const exists = db.users.some((u) => u.id === id);
    if (!exists) {
        return res.status(404).json({ message: 'Користувача не знайдено' });
    }

    db.users = db.users.filter((u) => u.id !== id);
    if (db.entries && db.entries[id]) delete db.entries[id];
    if (db.tags && db.tags[id]) delete db.tags[id];
    if (Array.isArray(db.friendships)) {
        db.friendships = db.friendships.filter((pair) => !pair.includes(id));
    }
    if (Array.isArray(db.friendRequests)) {
        db.friendRequests = db.friendRequests.filter((r) => r.fromUserId !== id && r.toUserId !== id);
    }

    writeDb(db);
    return res.json({ deleted: id });
});

app.put('/api/admin/feed/:id', authMiddleware, adminMiddleware, (req, res) => {
    const { id } = req.params;
    const { text } = req.body || {};
    if (typeof text !== 'string' || !text.trim()) {
        return res.status(400).json({ message: 'Текст історії не може бути порожнім' });
    }

    const db = readDb();
    if (id.startsWith('entry:')) {
        const [, ownerId, dateKey] = id.split(':');
        const entry = db.entries?.[ownerId]?.[dateKey];
        if (!entry) return res.status(404).json({ message: 'Історію не знайдено' });
        entry.note = text.trim();
        entry.updatedAt = new Date().toISOString();
        writeDb(db);
        return res.json({ id, text: entry.note });
    }

    const post = (db.feed || []).find((p) => p.id === id);
    if (!post) return res.status(404).json({ message: 'Публікацію не знайдено' });
    post.text = text.trim();
    writeDb(db);
    return res.json({ id, text: post.text });
});

app.delete('/api/admin/feed/:id', authMiddleware, adminMiddleware, (req, res) => {
    const { id } = req.params;
    const db = readDb();

    if (id.startsWith('entry:')) {
        const [, ownerId, dateKey] = id.split(':');
        const entry = db.entries?.[ownerId]?.[dateKey];
        if (!entry) return res.status(404).json({ message: 'Історію не знайдено' });
        entry.isPublic = false;
        writeDb(db);
        return res.json({ deleted: id });
    }

    db.feed = (db.feed || []).filter((p) => p.id !== id);
    writeDb(db);
    return res.json({ deleted: id });
});

app.listen(PORT, () => {
    console.log(`Streak Diary Express API running on http://localhost:${PORT}`);
});
