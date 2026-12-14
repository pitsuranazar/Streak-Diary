import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import FriendsPage from './FriendsPage';

describe('FriendsPage', () => {
    beforeEach(() => {
        localStorage.clear();
        vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
            if (String(url).endsWith('/friends')) {
                return Promise.resolve({
                    ok: true,
                    json: () =>
                        Promise.resolve({
                            friends: [
                                { id: 'u2', initial: 'U2', color: '#6366f1', name: 'FriendUser', streak: 3, desc: '🔥 Серія: 3 дн.' },
                            ],
                            incomingRequests: [
                                { id: 'req-1', fromUserId: 'u3', name: 'NewUser', initial: 'NU', streak: 1 },
                            ],
                            outgoingRequests: [],
                        }),
                });
            }
            return Promise.resolve({
                ok: true,
                json: () => Promise.resolve({ accepted: 'req-1', friend: { id: 'u3', initial: 'NU', name: 'NewUser', desc: '🔥 Серія: 1 дн.' } }),
            });
        });
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('відображає друзів із реальним стріком та дозволяє прийняти вхідну заявку', async () => {
        render(
            <MemoryRouter initialEntries={['/friends']}>
                <FriendsPage isLoggedIn={true} onLogout={vi.fn()} user={{ id: 'u1' }} />
            </MemoryRouter>,
        );

        await waitFor(() => {
            expect(screen.getByText('FriendUser')).toBeInTheDocument();
            expect(screen.getByText('🔥 Серія: 3 дн.')).toBeInTheDocument();
            expect(screen.getByText('NewUser')).toBeInTheDocument();
        });

        fireEvent.click(screen.getByText('Прийняти'));

        await waitFor(() => {
            expect(screen.getByText('Ви прийняли заявку від NewUser')).toBeInTheDocument();
        });
    });
});
