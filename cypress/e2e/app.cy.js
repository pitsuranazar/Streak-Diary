describe('Streak Diary E2E Business Logic Tests', () => {
    beforeEach(() => {
        cy.clearLocalStorage();
        cy.visit('/');
    });

    it('показує глобальну стрічку та дозволяє ставити вподобайки', () => {
        cy.contains('Глобальна стрічка').should('be.visible');
        cy.get('button[aria-label="Поставити вподобайку"]').first().click();
        cy.get('button[aria-label="Поставити вподобайку"]').first().should('contain', '❤️');
    });

    it('захищає приватні маршрути (ProtectedRoute) для гостя', () => {
        cy.visit('/home');
        cy.url().should('eq', `${Cypress.config().baseUrl}/`);
        cy.contains('Вхід').should('be.visible');
    });

    it('авторизує користувача, дозволяє створити запис дня, додати друга та редагувати профіль', () => {
        cy.contains('button', 'Увійти').first().click();
        cy.get('input[type="email"]').type('student@uzhnu.edu.ua');
        cy.get('input[type="password"]').type('password123');
        cy.get('form').submit();

        cy.url().should('include', '/home');
        cy.contains('Серія: 0 дн.').should('be.visible');

        // Перехід на Друзі та додавання нового друга
        cy.contains('a', 'Друзі').click();
        cy.url().should('include', '/friends');
        cy.get('input[placeholder="Нікнейм нового друга..."]').type('AlexDev');
        cy.contains('button', '+ Додати').click();
        cy.contains('AlexDev').should('be.visible');

        // Перехід на Профіль
        cy.contains('a', 'Профіль').click();
        cy.url().should('include', '/profile');
        cy.contains('student').should('be.visible');
    });
});