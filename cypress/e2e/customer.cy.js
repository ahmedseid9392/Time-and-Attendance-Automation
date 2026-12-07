import customerPage from '../pages/CustomerPage';
import { findTestRow, uniqueName } from '../support/testHelpers';

describe('Time - Customers', () => {
  let rows;
  let cleanupNames;

  before(() => {
    cy.task('readExcel', {
      file: 'cypress/data/time-data.xlsx',
      sheet: 'Customers',
    }).then((data) => {
      rows = data;
    });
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
    const row = findTestRow(rows, 'TC_CUS_001');
    const name = uniqueName(row.namePrefix);
    cleanupNames.push(name);

    customerPage.visitAdd();
    customerPage.addCustomer(name);
    cy.contains(row.expected).should('be.visible');
    customerPage.visitList();
    customerPage.rowByName(name).should('contain.text', name);
  });

  it('TC_CUS_002: requires a customer name', () => {
    const row = findTestRow(rows, 'TC_CUS_002');

    customerPage.visitAdd();
    customerPage.addCustomer(row.name);
    customerPage.nameInput()
      .closest('.oxd-input-group')
      .find('.oxd-input-field-error-message')
      .should('have.text', row.expected);
  });

  it('TC_CUS_003: rejects a duplicate customer name', () => {
    const row = findTestRow(rows, 'TC_CUS_003');
    const name = uniqueName(row.namePrefix);
    cleanupNames.push(name);

    customerPage.visitAdd();
    customerPage.addCustomer(name);
    cy.contains('Successfully Saved').should('be.visible');

    customerPage.visitAdd();
    customerPage.addCustomer(name);
    cy.contains(new RegExp(row.expected, 'i')).should('be.visible');
  });

  it('TC_CUS_004: rejects a customer name over the limit', () => {
    const row = findTestRow(rows, 'TC_CUS_004');
    const prefix = `QA_${row.namePrefix}_`;
    const name = prefix.padEnd(Number(row.testLength), 'C');
    cleanupNames.push(name);

    customerPage.visitAdd();
    customerPage.nameInput().type(name);
    customerPage.nameInput().invoke('val').then((enteredName) => {
      if (enteredName) cleanupNames.push(enteredName);
    });
    cy.get('button[type="submit"]').click();
    cy.contains(/maximum|length|characters|limit|exceed/i).should('be.visible');
  });

  it('TC_CUS_005: edits a customer name and verifies it persists', () => {
    const row = findTestRow(rows, 'TC_CUS_005');
    const oldName = uniqueName(row.namePrefix);
    const newName = uniqueName(row.editedPrefix);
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
    const row = findTestRow(rows, 'TC_CUS_006');
    const name = uniqueName(row.namePrefix);
    cleanupNames.push(name);

    customerPage.visitAdd();
    customerPage.addCustomer(name);
    cy.contains('Successfully Saved').should('be.visible');

    customerPage.deleteCustomer(name);
    customerPage.assertNotListed(name);
  });
});
