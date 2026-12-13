import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';

describe('ProtectedRoute', () => {
    it('перенаправляє неавторизованого користувача на / та викликає onRequireAuth', () => {
        const onRequireAuth = vi.fn();

        render(
            <MemoryRouter initialEntries={['/home']}>
                <Routes>
                    <Route path="/" element={<div>Public Page</div>} />
                    <Route
                        path="/home"
                        element={
                            <ProtectedRoute isLoggedIn={false} onRequireAuth={onRequireAuth}>
                                <div>Private Page</div>
                            </ProtectedRoute>
                        }
                    />
                </Routes>
            </MemoryRouter>,
        );

        expect(screen.getByText('Public Page')).toBeInTheDocument();
        expect(screen.queryByText('Private Page')).not.toBeInTheDocument();
        expect(onRequireAuth).toHaveBeenCalledTimes(1);
    });

    it('рендерить дочірній компонент для авторизованого користувача', () => {
        render(
            <MemoryRouter initialEntries={['/home']}>
                <Routes>
                    <Route
                        path="/home"
                        element={
                            <ProtectedRoute isLoggedIn={true} onRequireAuth={vi.fn()}>
                                <div>Private Page</div>
                            </ProtectedRoute>
                        }
                    />
                </Routes>
            </MemoryRouter>,
        );

        expect(screen.getByText('Private Page')).toBeInTheDocument();
    });
});
