import { useState } from 'react';
import Sidebar from '../Sidebar/Sidebar';
import Calendar from '../Calendar/Calendar';
import styles from './ProfilePage.module.css';

export default function ProfilePage({
    isLoggedIn = true,
    onLogout,
    user,
    onUpdateProfile,
    entries,
    tags,
    streak,
    totalEntries,
    onSaveEntry,
    onAddTag,
}) {
    const [isEditing, setIsEditing] = useState(false);
    const [nickname, setNickname] = useState(user?.nickname || '');
    const [bio, setBio] = useState(user?.bio || '');

    const displayName = user?.firstName || user?.lastName
        ? `${user.firstName || ''} ${user.lastName || ''}`.trim()
        : user?.nickname || 'Користувач';

    const avatarLetters = (displayName || 'U').slice(0, 2).toUpperCase();

    const handleSaveProfile = async (e) => {
        e.preventDefault();
        if (onUpdateProfile) {
            await onUpdateProfile({ nickname: nickname.trim() || user?.nickname, bio: bio.trim() });
        }
        setIsEditing(false);
    };

    return (
        <div className={styles.pageLayout}>
            <Sidebar
                isLoggedIn={isLoggedIn}
                isAdmin={user?.role === 'admin'}
                onLogout={onLogout}
            />

            <main className={styles.contentWrapper}>
                {/* Картка інформації профілю */}
                <div className={styles.profileCard}>
                    <div className={styles.profileTop}>
                        <div className={styles.userBlock}>
                            <div className={styles.avatar}>{avatarLetters}</div>
                            <div className={styles.userInfo}>
                                <h2 className={styles.userName}>{displayName}</h2>
                                <p className={styles.userBio}>
                                    {user?.bio || 'Особистий профіль та історія активності'}
                                </p>
                                <span className={styles.statsLine}>
                                    🔥 Поточна серія: {streak} дн. • Записів у щоденнику: {totalEntries}
                                </span>
                            </div>
                        </div>

                        <button
                            type="button"
                            className={styles.editBtn}
                            onClick={() => setIsEditing((prev) => !prev)}
                        >
                            {isEditing ? 'Скасувати' : 'Редагувати профіль'}
                        </button>
                    </div>

                    {isEditing && (
                        <form className={styles.editForm} onSubmit={handleSaveProfile}>
                            <input
                                type="text"
                                className={styles.editInput}
                                placeholder="Нікнейм"
                                value={nickname}
                                onChange={(e) => setNickname(e.target.value)}
                            />
                            <input
                                type="text"
                                className={styles.editInput}
                                placeholder="Короткий опис про себе"
                                value={bio}
                                onChange={(e) => setBio(e.target.value)}
                            />
                            <div className={styles.editActions}>
                                <button type="submit" className={styles.saveBtn}>
                                    Зберегти
                                </button>
                            </div>
                        </form>
                    )}
                </div>

                <Calendar
                    entries={entries}
                    tags={tags}
                    streak={streak}
                    onSaveEntry={onSaveEntry}
                    onAddTag={onAddTag}
                />
            </main>
        </div>
    );
}
