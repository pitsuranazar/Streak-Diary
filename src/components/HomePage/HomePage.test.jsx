import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import HomePage from './HomePage';

describe('HomePage', () => {
    it('рендерить Sidebar та Calendar з переданою серією', () => {
        render(
            <MemoryRouter initialEntries={['/home']}>
                <HomePage
                    isLoggedIn={true}
                    onLogout={vi.fn()}
                    entries={{}}
                    tags={[]}
                    streak={5}
                    onSaveEntry={vi.fn()}
                    onAddTag={vi.fn()}
                />
            </MemoryRouter>,
        );

        expect(screen.getByText('Streak Diary')).toBeInTheDocument();
        expect(screen.getByText('🔥 Серія: 5 дн.')).toBeInTheDocument();
    });
});
