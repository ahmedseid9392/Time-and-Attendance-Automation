
import loginPage from '../pages/LoginPage';

describe('Login', () => {
  it('TC_LOGIN_001: Admin can log in', () => {
    loginPage.visit();
    cy.fixture('cypress.env.json').then(({ adminUser, adminPass }) => {
      loginPage.login(adminUser, adminPass);
    });

    cy.location('pathname').should('include', '/dashboard');
    cy.get('h6').should('contain.text', 'Dashboard');
  });
});