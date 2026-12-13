import { useState } from 'react';
import Sidebar from './Sidebar/Sidebar';
import { moodToGrayColor } from '../hooks/useDiary';
import styles from './PublicGlobalPage.module.css';

export default function PublicGlobalPage({
    isLoggedIn = false,
    isAdmin = false,
    onOpenLogin,
    onOpenRegister,
    onLogout,
    posts = [],
    loading = false,
    onToggleLike,
    onAdminEditPost,
    onAdminDeletePost,
}) {
    const [selectedPostId, setSelectedPostId] = useState(null);
    const [isEditingStory, setIsEditingStory] = useState(false);
    const [editStoryText, setEditStoryText] = useState('');

    const selectedPost = posts.find((p) => p.id === selectedPostId) || null;

    const handleLikeClick = (e, postId) => {
        e.stopPropagation();
        if (!isLoggedIn) {
            if (onOpenLogin) onOpenLogin();
            return;
        }
        if (onToggleLike) onToggleLike(postId);
    };

    const handleOpenStory = (post) => {
        setSelectedPostId(post.id);
        setIsEditingStory(false);
        setEditStoryText(post.text || '');
    };

    const handleSaveAdminEdit = async (e) => {
        e.preventDefault();
        if (!selectedPost || !onAdminEditPost || !editStoryText.trim()) return;
        await onAdminEditPost(selectedPost.id, editStoryText.trim());
        setIsEditingStory(false);
    };

    const handleAdminDelete = async () => {
        if (!selectedPost || !onAdminDeletePost) return;
        await onAdminDeletePost(selectedPost.id);
        setSelectedPostId(null);
    };

    return (
        <div className={styles.pageLayout}>
            <Sidebar
                isLoggedIn={isLoggedIn}
                isAdmin={isAdmin}
                onOpenLogin={onOpenLogin}
                onOpenRegister={onOpenRegister}
                onLogout={onLogout}
            />

            <main className={styles.contentWrapper}>
                <div className={styles.feedCard}>
                    <div className={styles.feedHeader}>
                        <h2 className={styles.feedTitle}>Глобальна стрічка</h2>
                        <span className={styles.feedSubtitle}>
                            {loading ? 'Завантаження...' : 'Натисніть на історію для перегляду'}
                        </span>
                    </div>

                    <div className={styles.postList}>
                        {posts.map((post) => (
                            <div
                                key={post.id}
                                className={`${styles.postItem} ${styles.postItemClickable}`}
                                onClick={() => handleOpenStory(post)}
                                role="button"
                                tabIndex={0}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                        handleOpenStory(post);
                                    }
                                }}
                            >
                                <div className={styles.postLeft}>
                                    <div
                                        className={styles.avatar}
                                        style={{ backgroundColor: post.color || '#6366f1' }}
                                    >
                                        {post.initial}
                                    </div>
                                    <div className={styles.postInfo}>
                                        <span className={styles.userName}>{post.author}</span>
                                        <span className={styles.postText}>{post.text}</span>
                                    </div>
                                </div>

                                <div className={styles.postRight}>
                                    <button
                                        type="button"
                                        className={`${styles.likeBtn} ${
                                            isLoggedIn && post.likedByMe ? styles.likeBtnActive : ''
                                        }`}
                                        onClick={(e) => handleLikeClick(e, post.id)}
                                        aria-label="Поставити вподобайку"
                                        title={isLoggedIn ? 'Поставити вподобайку' : 'Увійдіть, щоб ставити вподобайки'}
                                    >
                                        <span>{isLoggedIn && post.likedByMe ? '❤️' : '🤍'}</span>
                                        <span>{post.likes}</span>
                                    </button>
                                    <span className={styles.postMeta}>{post.time}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </main>

            {/* Модальне вікно перегляду окремої історії */}
            {selectedPost && (
                <div
                    className={styles.modalOverlay}
                    onClick={() => setSelectedPostId(null)}
                >
                    <div
                        className={styles.storyModal}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            type="button"
                            className={styles.closeBtn}
                            onClick={() => setSelectedPostId(null)}
                            aria-label="Закрити історію"
                        >
                            ✕
                        </button>

                        <div className={styles.postLeft}>
                            <div
                                className={styles.avatar}
                                style={{ backgroundColor: selectedPost.color || '#6366f1' }}
                            >
                                {selectedPost.initial}
                            </div>
                            <div className={styles.postInfo}>
                                <span className={styles.userName}>{selectedPost.author}</span>
                                <span className={styles.postMeta}>
                                    {selectedPost.dateKey ? `${selectedPost.dateKey} • ` : ''}
                                    {selectedPost.time}
                                </span>
                            </div>
                        </div>

                        {isEditingStory ? (
                            <form onSubmit={handleSaveAdminEdit} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                <textarea
                                    value={editStoryText}
                                    onChange={(e) => setEditStoryText(e.target.value)}
                                    rows={4}
                                    style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #d1d5e5' }}
                                />
                                <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                                    <button type="button" className={styles.likeBtn} onClick={() => setIsEditingStory(false)}>
                                        Скасувати
                                    </button>
                                    <button type="submit" className={styles.likeBtn} style={{ backgroundColor: '#5450e4', color: '#fff', borderColor: '#5450e4' }}>
                                        Зберегти
                                    </button>
                                </div>
                            </form>
                        ) : (
                            <div className={styles.storyBody}>{selectedPost.text}</div>
                        )}

                        {selectedPost.tags?.length > 0 && (
                            <div className={styles.tagsRow}>
                                {selectedPost.tags.map((tag) => (
                                    <span key={tag.id} className={styles.tagBadge}>
                                        <span
                                            className={styles.tagDot}
                                            style={{ backgroundColor: tag.color }}
                                        />
                                        <span>{tag.name}</span>
                                    </span>
                                ))}
                            </div>
                        )}

                        <div className={styles.storyMetaRow}>
                            {typeof selectedPost.mood === 'number' ? (
                                <div className={styles.moodChip}>
                                    <span>Оцінка дня: {selectedPost.mood}%</span>
                                    <span
                                        className={styles.moodBox}
                                        style={{ backgroundColor: moodToGrayColor(selectedPost.mood) }}
                                    />
                                </div>
                            ) : (
                                <span />
                            )}

                            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                {isAdmin && !isEditingStory && (
                                    <>
                                        <button
                                            type="button"
                                            className={styles.likeBtn}
                                            onClick={() => {
                                                setEditStoryText(selectedPost.text || '');
                                                setIsEditingStory(true);
                                            }}
                                        >
                                            Редагувати
                                        </button>
                                        <button
                                            type="button"
                                            className={styles.likeBtn}
                                            style={{ color: '#ef4444', borderColor: '#fecaca' }}
                                            onClick={handleAdminDelete}
                                        >
                                            Видалити
                                        </button>
                                    </>
                                )}

                                <button
                                    type="button"
                                    className={`${styles.likeBtn} ${
                                        isLoggedIn && selectedPost.likedByMe ? styles.likeBtnActive : ''
                                    }`}
                                    onClick={(e) => handleLikeClick(e, selectedPost.id)}
                                >
                                    <span>{isLoggedIn && selectedPost.likedByMe ? '❤️' : '🤍'}</span>
                                    <span>{selectedPost.likes}</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}