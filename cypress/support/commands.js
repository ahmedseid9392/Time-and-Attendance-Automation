// ***********************************************
// This example commands.js shows you how to
// create various custom commands and overwrite
// existing commands.
//
// For more comprehensive examples of custom
// commands please read more here:
// https://on.cypress.io/custom-commands
// ***********************************************
//
//
// -- This is a parent command --
// Cypress.Commands.add('login', (email, password) => { ... })
//
const loginWithSession = (role, username, password) => {
  cy.session(
    [role, username],
    () => {
      cy.visit('/web/index.php/auth/login');
      cy.get('input[name="username"]').type(username);
      cy.get('input[name="password"]').type(password, { log: false });
      cy.get('button[type="submit"]').click();
      cy.url().should('include', '/dashboard');
    },
    {
      validate() {
        cy.request({
          url: '/web/index.php/dashboard/index',
          followRedirect: false,
          failOnStatusCode: false,
        }).its('status').should('eq', 200);
      },
    },
  );
  cy.visit('/web/index.php/dashboard/index');
};

Cypress.Commands.add('loginAsAdmin', () => {
  cy.env(['adminUser', 'adminPass']).then(({ adminUser, adminPass }) => {
    loginWithSession('admin', adminUser, adminPass);
  });
});

Cypress.Commands.add('loginAsEss', () => {
  cy.env(['essUser', 'essPass']).then(({ essUser, essPass }) => {
    loginWithSession('ess', essUser, essPass);
  });
});


//
// -- This is a child command --
// Cypress.Commands.add('drag', { prevSubject: 'element'}, (subject, options) => { ... })
//
//
// -- This is a dual command --
// Cypress.Commands.add('dismiss', { prevSubject: 'optional'}, (subject, options) => { ... })
//
//
// -- This will overwrite an existing command --
// Cypress.Commands.overwrite('visit', (originalFn, url, options) => { ... })