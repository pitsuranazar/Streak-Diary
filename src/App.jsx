import { useState } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import PublicGlobalPage from './components/PublicGlobalPage';
import HomePage from './components/HomePage/HomePage';
import FriendsPage from './components/FriendsPage/FriendsPage';
import ProfilePage from './components/ProfilePage/ProfilePage';
import ProtectedRoute from './components/ProtectedRoute/ProtectedRoute';
import AuthModal from './components/Auth/AuthModal';
import { useAuth } from './hooks/useAuth';
import { useDiary } from './hooks/useDiary';
import { useGlobalFeed } from './hooks/useGlobalFeed';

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
        addPost,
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
        if (payload.isPublic && payload.note) {
            const author = user?.nickname || user?.firstName || 'Користувач';
            await addPost({ author, text: payload.note });
        }
        return saved;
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
                            onOpenLogin={handleOpenLogin}
                            onOpenRegister={handleOpenRegister}
                            onLogout={handleLogout}
                            posts={posts}
                            loading={feedLoading}
                            onToggleLike={toggleLike}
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