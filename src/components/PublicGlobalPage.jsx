import Sidebar from './Sidebar/Sidebar';
import styles from './PublicGlobalPage.module.css';

export default function PublicGlobalPage({
    isLoggedIn = false,
    onOpenLogin,
    onOpenRegister,
    onLogout,
    posts = [],
    loading = false,
    onToggleLike,
}) {
    return (
        <div className={styles.pageLayout}>
            <Sidebar
                isLoggedIn={isLoggedIn}
                onOpenLogin={onOpenLogin}
                onOpenRegister={onOpenRegister}
                onLogout={onLogout}
            />

            <main className={styles.contentWrapper}>
                <div className={styles.feedCard}>
                    <div className={styles.feedHeader}>
                        <h2 className={styles.feedTitle}>Глобальна стрічка</h2>
                        <span className={styles.feedSubtitle}>
                            {loading ? 'Завантаження...' : 'Сортування за вподобайками'}
                        </span>
                    </div>

                    <div className={styles.postList}>
                        {posts.map((post) => (
                            <div key={post.id} className={styles.postItem}>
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
                                        onClick={() => {
                                            if (!isLoggedIn) {
                                                if (onOpenLogin) onOpenLogin();
                                                return;
                                            }
                                            if (onToggleLike) onToggleLike(post.id);
                                        }}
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
        </div>
    );
}