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

    it('відображає список друзів, підтримує пошук, додавання та видалення', async () => {
        render(
            <MemoryRouter initialEntries={['/friends']}>
                <FriendsPage isLoggedIn={true} onLogout={vi.fn()} />
            </MemoryRouter>,
        );

        expect(screen.getByText('Friend 1')).toBeInTheDocument();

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
        expect(screen.queryByText('Friend 1')).not.toBeInTheDocument();

        // Видалення
        fireEvent.click(screen.getByText('Видалити'));
        await waitFor(() => {
            expect(screen.queryByText('NazarFriend')).not.toBeInTheDocument();
        });
    });
});
