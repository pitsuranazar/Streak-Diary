import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Sidebar from './Sidebar';

describe('Sidebar', () => {
    it('відображає лише «Глобальна» та кнопки авторизації для гостя', () => {
        const onOpenLogin = vi.fn();
        const onOpenRegister = vi.fn();

        render(
            <MemoryRouter initialEntries={['/']}>
                <Sidebar
                    isLoggedIn={false}
                    onOpenLogin={onOpenLogin}
                    onOpenRegister={onOpenRegister}
                    onLogout={vi.fn()}
                />
            </MemoryRouter>,
        );

        expect(screen.getByText('Streak Diary')).toBeInTheDocument();
        expect(screen.getByText('Глобальна')).toBeInTheDocument();
        expect(screen.queryByText('Головна')).not.toBeInTheDocument();
        expect(screen.queryByText('Друзі')).not.toBeInTheDocument();
        expect(screen.queryByText('Профіль')).not.toBeInTheDocument();

        fireEvent.click(screen.getByText('Увійти'));
        expect(onOpenLogin).toHaveBeenCalledTimes(1);

        fireEvent.click(screen.getByText('Зареєструватись'));
        expect(onOpenRegister).toHaveBeenCalledTimes(1);
    });

    it('відображає повне меню та кнопку Вийти для авторизованого користувача', () => {
        const onLogout = vi.fn();

        render(
            <MemoryRouter initialEntries={['/home']}>
                <Sidebar
                    isLoggedIn={true}
                    onOpenLogin={vi.fn()}
                    onOpenRegister={vi.fn()}
                    onLogout={onLogout}
                />
            </MemoryRouter>,
        );

        expect(screen.getByText('Головна')).toBeInTheDocument();
        expect(screen.getByText('Глобальна')).toBeInTheDocument();
        expect(screen.getByText('Друзі')).toBeInTheDocument();
        expect(screen.getByText('Профіль')).toBeInTheDocument();

        fireEvent.click(screen.getByText('Вийти'));
        expect(onLogout).toHaveBeenCalledTimes(1);
    });
});
