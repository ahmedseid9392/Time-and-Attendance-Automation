import customerPage from '../pages/CustomerPage';

const uniqueCustomerName = (testId) =>
  `QA_${testId}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

describe('Time - Customers', () => {
  let rows;
  let cleanupNames;

  before(() => {
    cy.task('readExcel', {
      file: 'cypress/data/time-data.xlsx',
      sheet: 'Sheet1',
    }).then((data) => { rows = data; });
    cy.loginAsAdmin();
    customerPage.deleteStaleAutomationCustomers();
  });

  beforeEach(() => {
    cleanupNames = [];
    cy.loginAsAdmin();
  });

  afterEach(() => {
    const namesToClean = [...new Set(cleanupNames)].reverse();
    if (!namesToClean.length) return;

    cy.loginAsAdmin();
    namesToClean.forEach((name) => customerPage.deleteIfExists(name));
  });

  it('TC_CUS_001: adds a valid customer', () => {
    const row = rows.find((r) => r.testId === 'TC_CUS_001');
    const name = uniqueCustomerName(row.testId);
    cleanupNames.push(name);
    customerPage.visitAdd();
    customerPage.addCustomer(name);
    cy.contains(row.expected).should('be.visible');
    customerPage.visitList();
    customerPage.rowByName(name).should('contain.text', name);
  });

  it('TC_CUS_002: requires a customer name', () => {
    const row = rows.find((r) => r.testId === 'TC_CUS_002');
    customerPage.visitAdd();
    customerPage.addCustomer(row.name);
    customerPage.nameInput()
      .closest('.oxd-input-group')
      .find('.oxd-input-field-error-message')
      .should('have.text', row.expected);
  });

  it('TC_CUS_003: rejects a duplicate customer name', () => {
    const name = uniqueCustomerName('TC_CUS_003');
    cleanupNames.push(name);

    customerPage.visitAdd();
    customerPage.addCustomer(name);
    cy.contains('Successfully Saved').should('be.visible');

    customerPage.visitAdd();
    customerPage.addCustomer(name);
    cy.contains(/already exists/i).should('be.visible');
  });

  it('TC_CUS_004: rejects a customer name over the limit', () => {
    const name = 'C'.repeat(51);
    cleanupNames.push(name);

    customerPage.visitAdd();
    customerPage.nameInput().type(name);
    customerPage.nameInput().invoke('val').then((enteredName) => {
      if (enteredName) cleanupNames.push(enteredName);
    });
    cy.get('button[type="submit"]').click();
    cy.contains(/maximum|length|characters|limit/i).should('be.visible');
  });

  it('TC_CUS_005: edits a customer name and verifies it persists', () => {
    const oldName = uniqueCustomerName('TC_CUS_005');
    const newName = uniqueCustomerName('TC_CUS_005_EDITED');
    cleanupNames.push(oldName, newName);

    customerPage.visitAdd();
    customerPage.addCustomer(oldName);
    cy.contains('Successfully Saved').should('be.visible');

    cy.intercept('PUT', '**/api/v2/time/customers/*').as('updateCustomer');
    customerPage.editCustomer(oldName, newName);
    cy.wait('@updateCustomer').its('response.statusCode').should('eq', 200);

    cy.intercept('GET', '**/api/v2/time/customers?*').as('customerList');
    customerPage.visitList();
    cy.wait('@customerList').then(({ response }) => {
      expect(JSON.stringify(response.body)).to.include(newName);
    });
    customerPage.rowByName(newName).should('contain.text', newName);
  });

  it('TC_CUS_006: deletes an unused customer', () => {
    const name = uniqueCustomerName('TC_CUS_006');
    cleanupNames.push(name);

    customerPage.visitAdd();
    customerPage.addCustomer(name);
    cy.contains('Successfully Saved').should('be.visible');

    customerPage.deleteCustomer(name);
    customerPage.assertNotListed(name);
  });
});
