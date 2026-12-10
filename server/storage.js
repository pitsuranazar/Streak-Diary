import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_DIR = path.join(__dirname, 'data');
const DB_PATH = path.join(DB_DIR, 'db.json');

const DEFAULT_DB = {
    users: [],
    entries: {},
    tags: {},
    feed: [
        {
            id: 'post-1',
            initial: 'U1',
            color: '#6366f1',
            author: 'User 1',
            text: 'Виконано щоденну ціль та продовжено серію!',
            time: '10:00',
            createdAt: Date.now() - 3600000 * 4,
            likes: 5,
            likedBy: [],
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
            likedBy: [],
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
            likedBy: [],
        },
    ],
    friends: {},
};

export function readDb() {
    if (!fs.existsSync(DB_DIR)) {
        fs.mkdirSync(DB_DIR, { recursive: true });
    }
    if (!fs.existsSync(DB_PATH)) {
        fs.writeFileSync(DB_PATH, JSON.stringify(DEFAULT_DB, null, 2), 'utf-8');
        return structuredClone(DEFAULT_DB);
    }
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    return JSON.parse(raw);
}

export function writeDb(data) {
    if (!fs.existsSync(DB_DIR)) {
        fs.mkdirSync(DB_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
}
