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
        searchQuery,
        setSearchQuery,
        loading,
        addFriend,
        removeFriend,
    } = useFriends(user?.id);

    const [newFriendName, setNewFriendName] = useState('');

    const handleAddFriend = async (e) => {
        e.preventDefault();
        if (!newFriendName.trim()) return;
        await addFriend(newFriendName);
        setNewFriendName('');
    };

    return (
        <div className={styles.pageLayout}>
            <Sidebar
                isLoggedIn={isLoggedIn}
                onLogout={onLogout}
            />

            <main className={styles.contentWrapper}>
                {/* Пошук друзів */}
                <div className={styles.searchBox}>
                    <input
                        type="text"
                        className={styles.searchInput}
                        placeholder="Пошук серед друзів..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>

                {/* Додавання нового друга */}
                <form className={styles.searchBox} onSubmit={handleAddFriend}>
                    <input
                        type="text"
                        className={styles.searchInput}
                        placeholder="Нікнейм нового друга..."
                        value={newFriendName}
                        onChange={(e) => setNewFriendName(e.target.value)}
                    />
                    <button type="submit" className={styles.searchBtn}>
                        + Додати
                    </button>
                </form>

                <div className={styles.friendsCard}>
                    <h2 className={styles.cardTitle}>
                        Підписки ({totalFriends}) {loading ? '• Оновлення...' : ''}
                    </h2>

                    <div className={styles.list}>
                        {friends.length === 0 ? (
                            <span className={styles.status}>Друзів за запитом не знайдено</span>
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
