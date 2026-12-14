import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ProfilePage from './ProfilePage';

describe('ProfilePage', () => {
    it('відображає дані користувача, статистику та дозволяє редагувати профіль', async () => {
        const onUpdateProfile = vi.fn().mockResolvedValue({});

        render(
            <MemoryRouter initialEntries={['/profile']}>
                <ProfilePage
                    isLoggedIn={true}
                    onLogout={vi.fn()}
                    user={{ nickname: 'nazar_dev', bio: 'Студент УжНУ' }}
                    onUpdateProfile={onUpdateProfile}
                    entries={{}}
                    tags={[]}
                    streak={4}
                    totalEntries={10}
                    onSaveEntry={vi.fn()}
                    onAddTag={vi.fn()}
                />
            </MemoryRouter>,
        );

        expect(screen.getByText('nazar_dev')).toBeInTheDocument();
        expect(screen.getByText(/Поточна серія: 4 дн./)).toBeInTheDocument();

        fireEvent.click(screen.getByText('Редагувати профіль'));
        fireEvent.change(screen.getByPlaceholderText('Нікнейм'), { target: { value: 'nazar_new' } });
        fireEvent.click(screen.getByText('Зберегти'));

        await waitFor(() => {
            expect(onUpdateProfile).toHaveBeenCalledWith({
                nickname: 'nazar_new',
                bio: 'Студент УжНУ',
            });
        });
    });
});
