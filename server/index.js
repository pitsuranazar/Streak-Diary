import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import { readDb, writeDb } from './storage.js';
import { authMiddleware, signToken } from './middleware/auth.js';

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
    };
}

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

    const saved = {
        dateKey,
        note,
        mood,
        tagIds,
        isPublic: Boolean(isPublic),
        updatedAt: new Date().toISOString(),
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
app.get('/api/feed', (_req, res) => {
    const db = readDb();
    const result = db.feed.map((p) => ({
        id: p.id,
        initial: p.initial,
        color: p.color,
        author: p.author,
        text: p.text,
        time: p.time,
        createdAt: p.createdAt,
        likes: p.likes,
        likedByMe: false,
    }));
    return res.json(result);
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

app.post('/api/feed/:id/like', (req, res) => {
    const { id } = req.params;
    const db = readDb();
    const post = db.feed.find((p) => p.id === id);
    if (!post) {
        return res.status(404).json({ message: 'Публікацію не знайдено' });
    }

    post.likes += 1;
    writeDb(db);
    return res.json({ id: post.id, likes: post.likes });
});

// ========================
// FRIENDS
// ========================
app.get('/api/friends', authMiddleware, (req, res) => {
    const db = readDb();
    if (!db.friends[req.user.id]) {
        db.friends[req.user.id] = [
            { id: 'f-1', initial: 'F1', color: '#10b981', name: 'Friend 1', desc: 'Активний стрік • 12 днів' },
            { id: 'f-2', initial: 'F2', color: '#f97316', name: 'Friend 2', desc: 'Останній запис сьогодні • 5 днів' },
        ];
        writeDb(db);
    }
    return res.json(db.friends[req.user.id]);
});

app.post('/api/friends', authMiddleware, (req, res) => {
    const { name } = req.body || {};
    if (!name || !name.trim()) {
        return res.status(400).json({ message: 'Вкажіть нікнейм друга' });
    }

    const db = readDb();
    if (!db.friends[req.user.id]) {
        db.friends[req.user.id] = [];
    }

    const trimmed = name.trim();
    const newFriend = {
        id: `f-${Date.now()}`,
        initial: trimmed.slice(0, 2).toUpperCase(),
        color: '#6366f1',
        name: trimmed,
        desc: 'Новий друг • 1 день',
    };

    db.friends[req.user.id].unshift(newFriend);
    writeDb(db);
    return res.status(201).json(newFriend);
});

app.delete('/api/friends/:id', authMiddleware, (req, res) => {
    const { id } = req.params;
    const db = readDb();
    const list = db.friends[req.user.id] || [];
    db.friends[req.user.id] = list.filter((f) => f.id !== id);
    writeDb(db);
    return res.json({ deleted: id });
});

app.listen(PORT, () => {
    console.log(`Streak Diary Express API running on http://localhost:${PORT}`);
});
