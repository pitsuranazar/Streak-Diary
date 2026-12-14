import { useState } from 'react';
import Sidebar from '../Sidebar/Sidebar';
import { useFriends } from '../../hooks/useFriends';
import styles from './FriendsPage.module.css';

export default function FriendsPage({
    isLoggedIn = true,
    onLogout,
    user = null,
}) {
    const {
        friends,
        totalFriends,
        incomingRequests,
        outgoingRequests,
        searchQuery,
        setSearchQuery,
        loading,
        error,
        statusMessage,
        sendFriendRequest,
        acceptRequest,
        declineRequest,
        removeFriend,
    } = useFriends(user?.id);

    const [friendQuery, setFriendQuery] = useState('');

    const handleSendRequest = async (e) => {
        e.preventDefault();
        if (!friendQuery.trim()) return;
        const res = await sendFriendRequest(friendQuery);
        if (res) setFriendQuery('');
    };

    return (
        <div className={styles.pageLayout}>
            <Sidebar
                isLoggedIn={isLoggedIn}
                isAdmin={user?.role === 'admin'}
                onLogout={onLogout}
            />

            <main className={styles.contentWrapper}>
                {/* Пошук серед друзів */}
                <div className={styles.searchBox}>
                    <input
                        type="text"
                        className={styles.searchInput}
                        placeholder="Пошук серед друзів..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>

                {/* Надсилання заявки у друзі */}
                <form className={styles.searchBox} onSubmit={handleSendRequest}>
                    <input
                        type="text"
                        className={styles.searchInput}
                        placeholder="Нікнейм або email користувача..."
                        value={friendQuery}
                        onChange={(e) => setFriendQuery(e.target.value)}
                    />
                    <button type="submit" className={styles.searchBtn}>
                        Надіслати заявку
                    </button>
                </form>

                {error && (
                    <div style={{ color: '#ef4444', fontSize: '13px', maxWidth: '580px', width: '100%' }}>
                        {error}
                    </div>
                )}
                {statusMessage && (
                    <div style={{ color: '#10b981', fontSize: '13px', maxWidth: '580px', width: '100%' }}>
                        {statusMessage}
                    </div>
                )}

                {/* Вхідні заявки в друзі */}
                {incomingRequests.length > 0 && (
                    <div className={styles.friendsCard}>
                        <h2 className={styles.cardTitle}>
                            Вхідні заявки ({incomingRequests.length})
                        </h2>
                        <div className={styles.list}>
                            {incomingRequests.map((req) => (
                                <div key={req.id} className={styles.item}>
                                    <div className={styles.itemLeft}>
                                        <div className={styles.avatar} style={{ backgroundColor: '#f97316' }}>
                                            {req.initial}
                                        </div>
                                        <div className={styles.itemInfo}>
                                            <span className={styles.name}>{req.name}</span>
                                            <span className={styles.status}>
                                                🔥 Серія: {req.streak} дн. • Хоче додати вас у друзі
                                            </span>
                                        </div>
                                    </div>
                                    <div style={{ display: 'flex', gap: '8px' }}>
                                        <button
                                            type="button"
                                            className={styles.searchBtn}
                                            onClick={() => acceptRequest(req.id)}
                                        >
                                            Прийняти
                                        </button>
                                        <button
                                            type="button"
                                            className={styles.actionBtn}
                                            onClick={() => declineRequest(req.id)}
                                        >
                                            Відхилити
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Вихідні заявки */}
                {outgoingRequests.length > 0 && (
                    <div className={styles.friendsCard}>
                        <h2 className={styles.cardTitle}>
                            Надіслані заявки ({outgoingRequests.length})
                        </h2>
                        <div className={styles.list}>
                            {outgoingRequests.map((req) => (
                                <div key={req.id} className={styles.item}>
                                    <span className={styles.name}>{req.name}</span>
                                    <span className={styles.status}>Очікує підтвердження</span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Взаємні друзі */}
                <div className={styles.friendsCard}>
                    <h2 className={styles.cardTitle}>
                        Друзі ({totalFriends}) {loading ? '• Оновлення...' : ''}
                    </h2>

                    <div className={styles.list}>
                        {friends.length === 0 ? (
                            <span className={styles.status}>У вас ще немає друзів</span>
                        ) : (
                            friends.map((friend) => (
                                <div key={friend.id} className={styles.item}>
                                    <div className={styles.itemLeft}>
                                        <div
                                            className={styles.avatar}
                                            style={{ backgroundColor: friend.color || '#6366f1' }}
                                        >
                                            {friend.initial}
                                        </div>
                                        <div className={styles.itemInfo}>
                                            <span className={styles.name}>{friend.name}</span>
                                            <span className={styles.status}>{friend.desc}</span>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        className={styles.actionBtn}
                                        onClick={() => removeFriend(friend.id)}
                                    >
                                        Видалити
                                    </button>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
}
