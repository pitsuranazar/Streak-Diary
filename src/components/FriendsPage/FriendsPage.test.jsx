import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import FriendsPage from './FriendsPage';

describe('FriendsPage', () => {
    beforeEach(() => {
        localStorage.clear();
        vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'));
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('дозволяє додати, знайти та видалити друга для конкретного акаунту', async () => {
        render(
            <MemoryRouter initialEntries={['/friends']}>
                <FriendsPage isLoggedIn={true} onLogout={vi.fn()} user={{ id: 'u1' }} />
            </MemoryRouter>,
        );

        expect(screen.getByText('Друзів за запитом не знайдено')).toBeInTheDocument();

        // Додавання нового друга
        fireEvent.change(screen.getByPlaceholderText('Нікнейм нового друга...'), {
            target: { value: 'NazarFriend' },
        });
        fireEvent.click(screen.getByText('+ Додати'));

        await waitFor(() => {
            expect(screen.getByText('NazarFriend')).toBeInTheDocument();
        });

        // Пошук
        fireEvent.change(screen.getByPlaceholderText('Пошук серед друзів...'), {
            target: { value: 'NazarFriend' },
        });
        expect(screen.getByText('NazarFriend')).toBeInTheDocument();

        // Видалення
        fireEvent.click(screen.getByText('Видалити'));
        await waitFor(() => {
            expect(screen.queryByText('NazarFriend')).not.toBeInTheDocument();
        });
    });
});
