import jwt from 'jsonwebtoken';

export const JWT_SECRET = process.env.JWT_SECRET || 'streak_diary_dev_secret_key_2026';

export function signToken(user) {
    return jwt.sign(
        {
            id: user.id,
            email: user.email,
            nickname: user.nickname,
            role: user.role || 'user',
        },
        JWT_SECRET,
        { expiresIn: '7d' },
    );
}

export function authMiddleware(req, res, next) {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

    if (!token) {
        return res.status(401).json({ message: 'Необхідна авторизація (відсутній токен)' });
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded;
        return next();
    } catch {
        return res.status(401).json({ message: 'Недійсний або прострочений токен' });
    }
}

export function adminMiddleware(req, res, next) {
    if (req.user?.role !== 'admin') {
        return res.status(403).json({ message: 'Доступ дозволено лише адміністратору' });
    }
    return next();
}
