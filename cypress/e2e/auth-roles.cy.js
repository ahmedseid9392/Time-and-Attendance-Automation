import loginPage from '../pages/LoginPage';

describe('Authentication and roles', () => {
  it('TC_LOGIN_002: rejects a wrong password', () => {
    loginPage.visit();
    cy.fixture('cypress.env.json').then(({ adminUser }) => {
      loginPage.login(adminUser, `invalid-password-${Date.now()}`);
    });
    cy.location('pathname').should('include', '/auth/login');
    cy.contains('.oxd-alert-content-text', 'Invalid credentials').should('be.visible');
  });

  it('TC_LOGIN_003: requires username and password', () => {
    loginPage.visit();
    loginPage.submit();
    loginPage.usernameInput()
      .closest('.oxd-input-group')
      .find('.oxd-input-field-error-message')
      .should('have.text', 'Required');
    loginPage.passwordInput()
      .closest('.oxd-input-group')
      .find('.oxd-input-field-error-message')
      .should('have.text', 'Required');
  });

  it('TC_LOGIN_004: logout prevents access to a Time page', () => {
    // OrangeHRM can throw this exact error when dashboard requests race with logout.
    cy.on('uncaught:exception', (error) => {
      if (error.message.includes("Cannot read properties of undefined (reading 'response')")) {
        return false;
      }
    });

    cy.loginAsAdmin();
    loginPage.logout().then((logoutUrl) => {
      cy.visit('/web/index.php/auth/login');
      cy.request({
        url: logoutUrl,
        followRedirect: false,
        failOnStatusCode: false,
      }).then((response) => {
        expect(response.status).to.eq(302);
        expect(response.headers.location).to.include('/web/index.php/auth/login');
      });

      cy.request({
        url: '/web/index.php/time/viewMyTimesheet',
        followRedirect: false,
        failOnStatusCode: false,
      }).then((response) => {
        expect(response.status).to.eq(302);
        expect(response.headers.location).to.include('/web/index.php/auth/login');
      });

      cy.loginAsAdmin();
      cy.get('.oxd-userdropdown-tab').should('be.visible');
    });
  });

  it('TC_ROLE_001: ESS user cannot see the Admin menu', () => {
    cy.loginAsEss();
    cy.visit('/web/index.php/dashboard/index');
    cy.get('.oxd-main-menu').should('be.visible')
      .and('not.contain', 'Admin');
  });

  it('TC_ROLE_002: ESS user cannot open Add Customer', () => {
    cy.loginAsEss();
    cy.request({
      url: '/web/index.php/time/addCustomer',
      failOnStatusCode: false,
    }).its('status').should('eq', 403);
  });

  it('TC_ROLE_003: ESS user cannot open Employee Timesheets', () => {
    cy.loginAsEss();
    cy.request({
      url: '/web/index.php/time/viewEmployeeTimesheet',
      failOnStatusCode: false,
    }).its('status').should('eq', 403);
  });
});
