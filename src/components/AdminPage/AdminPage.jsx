import { useState, useEffect, useCallback } from 'react';
import Sidebar from '../Sidebar/Sidebar';
import { apiRequest } from '../../api/client';
import styles from './AdminPage.module.css';

export default function AdminPage({ isLoggedIn = true, isAdmin = true, onLogout, currentUser }) {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [editingId, setEditingId] = useState(null);
    const [editNick, setEditNick] = useState('');
    const [editBio, setEditBio] = useState('');

    const loadUsers = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await apiRequest('/admin/users', { method: 'GET' });
            setUsers(data);
        } catch (err) {
            setError(err.message || 'Не вдалося завантажити користувачів');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        let cancelled = false;
        apiRequest('/admin/users', { method: 'GET' })
            .then((data) => {
                if (!cancelled) setUsers(data);
            })
            .catch((err) => {
                if (!cancelled) setError(err.message || 'Не вдалося завантажити користувачів');
            });
        return () => {
            cancelled = true;
        };
    }, []);

    const startEdit = (u) => {
        setEditingId(u.id);
        setEditNick(u.nickname || '');
        setEditBio(u.bio || '');
    };

    const handleSave = async (e, id) => {
        e.preventDefault();
        try {
            const updated = await apiRequest(`/admin/users/${id}`, {
                method: 'PUT',
                body: JSON.stringify({ nickname: editNick, bio: editBio }),
            });
            setUsers((prev) => prev.map((u) => (u.id === id ? updated : u)));
            setEditingId(null);
        } catch (err) {
            setError(err.message || 'Помилка редагування');
        }
    };

    const handleDelete = async (id) => {
        try {
            await apiRequest(`/admin/users/${id}`, { method: 'DELETE' });
            setUsers((prev) => prev.filter((u) => u.id !== id));
        } catch (err) {
            setError(err.message || 'Помилка видалення');
        }
    };

    return (
        <div className={styles.pageLayout}>
            <Sidebar isLoggedIn={isLoggedIn} isAdmin={isAdmin} onLogout={onLogout} />

            <main className={styles.contentWrapper}>
                <div className={styles.card}>
                    <div className={styles.header}>
                        <h2 className={styles.title}>Адмін-панель (Користувачі: {users.length})</h2>
                        <button type="button" className={styles.btn} onClick={loadUsers}>
                            {loading ? 'Оновлення...' : 'Оновити'}
                        </button>
                    </div>

                    {error && <div style={{ color: '#ef4444', fontSize: '13px' }}>{error}</div>}

                    <div className={styles.list}>
                        {users.map((u) => (
                            <div key={u.id} className={styles.userRow}>
                                <div className={styles.rowTop}>
                                    <div className={styles.userMeta}>
                                        <span className={styles.userName}>
                                            {u.nickname}
                                            <span
                                                className={`${styles.roleBadge} ${
                                                    u.role === 'admin' ? styles.roleAdmin : ''
                                                }`}
                                            >
                                                {u.role}
                                            </span>
                                        </span>
                                        <span className={styles.userSub}>
                                            {u.email} • {u.bio || 'Без опису'}
                                        </span>
                                    </div>

                                    <div className={styles.actions}>
                                        <button
                                            type="button"
                                            className={styles.btn}
                                            onClick={() =>
                                                editingId === u.id ? setEditingId(null) : startEdit(u)
                                            }
                                        >
                                            {editingId === u.id ? 'Скасувати' : 'Редагувати'}
                                        </button>
                                        {u.id !== currentUser?.id && (
                                            <button
                                                type="button"
                                                className={`${styles.btn} ${styles.btnDanger}`}
                                                onClick={() => handleDelete(u.id)}
                                            >
                                                Видалити
                                            </button>
                                        )}
                                    </div>
                                </div>

                                {editingId === u.id && (
                                    <form className={styles.editForm} onSubmit={(e) => handleSave(e, u.id)}>
                                        <input
                                            type="text"
                                            className={styles.input}
                                            value={editNick}
                                            onChange={(e) => setEditNick(e.target.value)}
                                            placeholder="Нікнейм"
                                        />
                                        <input
                                            type="text"
                                            className={styles.input}
                                            value={editBio}
                                            onChange={(e) => setEditBio(e.target.value)}
                                            placeholder="Опис"
                                        />
                                        <button
                                            type="submit"
                                            className={`${styles.btn} ${styles.btnPrimary}`}
                                        >
                                            Зберегти
                                        </button>
                                    </form>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </main>
        </div>
    );
}
