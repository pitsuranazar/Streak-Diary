import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import PublicGlobalPage from './PublicGlobalPage';

describe('PublicGlobalPage', () => {
    const samplePosts = [
        {
            id: 'p1',
            initial: 'U1',
            color: '#6366f1',
            author: 'User 1',
            text: 'Тестова публікація',
            time: '12:00',
            likes: 4,
            likedByMe: false,
        },
    ];

    it('відкриває форму входу замість лайка для неавторизованого гостя', () => {
        const onToggleLike = vi.fn();
        const onOpenLogin = vi.fn();

        render(
            <MemoryRouter>
                <PublicGlobalPage
                    isLoggedIn={false}
                    posts={samplePosts}
                    onToggleLike={onToggleLike}
                    onOpenLogin={onOpenLogin}
                    onOpenRegister={vi.fn()}
                    onLogout={vi.fn()}
                />
            </MemoryRouter>,
        );

        expect(screen.getByText('Глобальна стрічка')).toBeInTheDocument();
        fireEvent.click(screen.getByLabelText('Поставити вподобайку'));
        expect(onToggleLike).not.toHaveBeenCalled();
        expect(onOpenLogin).toHaveBeenCalledTimes(1);
    });

    it('дозволяє ставити вподобайку авторизованому користувачу', () => {
        const onToggleLike = vi.fn();

        render(
            <MemoryRouter>
                <PublicGlobalPage
                    isLoggedIn={true}
                    posts={samplePosts}
                    onToggleLike={onToggleLike}
                    onOpenLogin={vi.fn()}
                    onOpenRegister={vi.fn()}
                    onLogout={vi.fn()}
                />
            </MemoryRouter>,
        );

        fireEvent.click(screen.getByLabelText('Поставити вподобайку'));
        expect(onToggleLike).toHaveBeenCalledWith('p1');
    });
});
