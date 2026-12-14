import { useState } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import PublicGlobalPage from './components/PublicGlobalPage';
import HomePage from './components/HomePage/HomePage';
import FriendsPage from './components/FriendsPage/FriendsPage';
import ProfilePage from './components/ProfilePage/ProfilePage';
import AdminPage from './components/AdminPage/AdminPage';
import ProtectedRoute from './components/ProtectedRoute/ProtectedRoute';
import AuthModal from './components/Auth/AuthModal';
import { useAuth } from './hooks/useAuth';
import { useDiary } from './hooks/useDiary';
import { useGlobalFeed } from './hooks/useGlobalFeed';
import { apiRequest } from './api/client';

export default function App() {
    const {
        user,
        isLoggedIn,
        loading: authLoading,
        error: authError,
        login,
        register,
        updateProfile,
        logout,
    } = useAuth();

    const isAdmin = user?.role === 'admin';

    const {
        entries,
        tags,
        streak,
        totalEntries,
        saveEntry,
        addTag,
    } = useDiary(user?.id);

    const {
        posts,
        loading: feedLoading,
        fetchPosts,
        toggleLike,
    } = useGlobalFeed(user?.id);

    const [authModal, setAuthModal] = useState({
        isOpen: false,
        mode: 'login',
    });

    const navigate = useNavigate();

    const handleOpenLogin = () => {
        setAuthModal({ isOpen: true, mode: 'login' });
    };

    const handleOpenRegister = () => {
        setAuthModal({ isOpen: true, mode: 'register' });
    };

    const handleCloseAuth = () => {
        setAuthModal({ isOpen: false, mode: 'login' });
    };

    const handleLogin = async (credentials) => {
        await login(credentials);
        handleCloseAuth();
        navigate('/home');
    };

    const handleRegister = async (userData) => {
        await register(userData);
        handleCloseAuth();
        navigate('/home');
    };

    const handleLogout = () => {
        logout();
        navigate('/');
    };

    const handleSaveEntry = async (dateKey, payload) => {
        const saved = await saveEntry(dateKey, payload);
        await fetchPosts();
        return saved;
    };

    const handleAdminEditPost = async (postId, newText) => {
        await apiRequest(`/admin/feed/${encodeURIComponent(postId)}`, {
            method: 'PUT',
            body: JSON.stringify({ text: newText }),
        });
        await fetchPosts();
    };

    const handleAdminDeletePost = async (postId) => {
        await apiRequest(`/admin/feed/${encodeURIComponent(postId)}`, {
            method: 'DELETE',
        });
        await fetchPosts();
    };

    return (
        <div>
            <Routes>
                {/* Публічний маршрут глобальної стрічки */}
                <Route
                    path="/"
                    element={
                        <PublicGlobalPage
                            isLoggedIn={isLoggedIn}
                            isAdmin={isAdmin}
                            onOpenLogin={handleOpenLogin}
                            onOpenRegister={handleOpenRegister}
                            onLogout={handleLogout}
                            posts={posts}
                            loading={feedLoading}
                            onToggleLike={toggleLike}
                            onAdminEditPost={handleAdminEditPost}
                            onAdminDeletePost={handleAdminDeletePost}
                        />
                    }
                />
                <Route
                    path="/global"
                    element={<Navigate to="/" replace />}
                />

                {/* Захищені приватні маршрути */}
                <Route
                    path="/home"
                    element={
                        <ProtectedRoute
                            isLoggedIn={isLoggedIn}
                            onRequireAuth={handleOpenLogin}
                        >
                            <HomePage
                                isLoggedIn={isLoggedIn}
                                isAdmin={isAdmin}
                                onLogout={handleLogout}
                                entries={entries}
                                tags={tags}
                                streak={streak}
                                onSaveEntry={handleSaveEntry}
                                onAddTag={addTag}
                            />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/friends"
                    element={
                        <ProtectedRoute
                            isLoggedIn={isLoggedIn}
                            onRequireAuth={handleOpenLogin}
                        >
                            <FriendsPage
                                isLoggedIn={isLoggedIn}
                                onLogout={handleLogout}
                                user={user}
                            />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/profile"
                    element={
                        <ProtectedRoute
                            isLoggedIn={isLoggedIn}
                            onRequireAuth={handleOpenLogin}
                        >
                            <ProfilePage
                                isLoggedIn={isLoggedIn}
                                onLogout={handleLogout}
                                user={user}
                                onUpdateProfile={updateProfile}
                                entries={entries}
                                tags={tags}
                                streak={streak}
                                totalEntries={totalEntries}
                                onSaveEntry={handleSaveEntry}
                                onAddTag={addTag}
                            />
                        </ProtectedRoute>
                    }
                />

                {/* Маршрут Адмін-панелі (тільки для Суперназара / admin) */}
                <Route
                    path="/admin"
                    element={
                        <ProtectedRoute
                            isLoggedIn={isLoggedIn && isAdmin}
                            onRequireAuth={handleOpenLogin}
                        >
                            <AdminPage
                                isLoggedIn={isLoggedIn}
                                isAdmin={isAdmin}
                                onLogout={handleLogout}
                                currentUser={user}
                            />
                        </ProtectedRoute>
                    }
                />

                {/* Fallback для неіснуючих маршрутів */}
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>

            {/* Модальне вікно авторизації */}
            {!isLoggedIn && authModal.isOpen && (
                <AuthModal
                    initialMode={authModal.mode}
                    onClose={handleCloseAuth}
                    onLogin={handleLogin}
                    onRegister={handleRegister}
                    loading={authLoading}
                    error={authError}
                />
            )}
        </div>
    );
}