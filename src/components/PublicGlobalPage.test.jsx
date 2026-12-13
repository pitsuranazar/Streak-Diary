import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import PublicGlobalPage from './PublicGlobalPage';

describe('PublicGlobalPage', () => {
    it('відображає список публікацій та викликає onToggleLike при кліку на лайк', () => {
        const onToggleLike = vi.fn();
        const posts = [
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

        render(
            <MemoryRouter>
                <PublicGlobalPage
                    isLoggedIn={false}
                    posts={posts}
                    onToggleLike={onToggleLike}
                    onOpenLogin={vi.fn()}
                    onOpenRegister={vi.fn()}
                    onLogout={vi.fn()}
                />
            </MemoryRouter>,
        );

        expect(screen.getByText('Глобальна стрічка')).toBeInTheDocument();
        expect(screen.getByText('Тестова публікація')).toBeInTheDocument();

        fireEvent.click(screen.getByLabelText('Поставити вподобайку'));
        expect(onToggleLike).toHaveBeenCalledWith('p1');
    });
});
