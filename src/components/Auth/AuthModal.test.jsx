import { render, screen, fireEvent } from '@testing-library/react';
import AuthModal from './AuthModal';

describe('AuthModal', () => {
    it('відправляє форму входу та перемикає видимість пароля', () => {
        const onLogin = vi.fn();
        const onClose = vi.fn();

        render(
            <AuthModal
                initialMode="login"
                onClose={onClose}
                onLogin={onLogin}
                onRegister={vi.fn()}
            />,
        );

        const emailInput = screen.getByLabelText('Електронна пошта');
        const passwordInput = screen.getByLabelText('Пароль');
        const showPassCheckbox = screen.getByLabelText('Показати пароль');

        expect(passwordInput).toHaveAttribute('type', 'password');
        fireEvent.click(showPassCheckbox);
        expect(passwordInput).toHaveAttribute('type', 'text');

        fireEvent.change(emailInput, { target: { value: 'test@uzhnu.edu.ua' } });
        fireEvent.change(passwordInput, { target: { value: 'secret123' } });
        fireEvent.submit(emailInput.closest('form'));

        expect(onLogin).toHaveBeenCalledWith({
            email: 'test@uzhnu.edu.ua',
            password: 'secret123',
        });

        fireEvent.click(screen.getByLabelText('Закрити'));
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('перемикається на реєстрацію та перевіряє збіг паролів', () => {
        const onRegister = vi.fn();
        const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});

        render(
            <AuthModal
                initialMode="register"
                onClose={vi.fn()}
                onLogin={vi.fn()}
                onRegister={onRegister}
                error="Тестова помилка"
            />,
        );

        expect(screen.getByText('Тестова помилка')).toBeInTheDocument();

        fireEvent.change(screen.getByLabelText('Нікнейм'), { target: { value: 'nazar' } });
        fireEvent.change(screen.getByLabelText('Електронна пошта'), { target: { value: 'nazar@uzhnu.edu.ua' } });
        fireEvent.change(screen.getByLabelText('Пароль'), { target: { value: '123456' } });
        fireEvent.change(screen.getByLabelText('Повторіть пароль'), { target: { value: '000000' } });

        fireEvent.submit(screen.getByLabelText('Нікнейм').closest('form'));
        expect(alertSpy).toHaveBeenCalledWith('Паролі не співпадають!');
        expect(onRegister).not.toHaveBeenCalled();

        fireEvent.change(screen.getByLabelText('Повторіть пароль'), { target: { value: '123456' } });
        fireEvent.submit(screen.getByLabelText('Нікнейм').closest('form'));
        expect(onRegister).toHaveBeenCalledTimes(1);

        alertSpy.mockRestore();
    });
});
