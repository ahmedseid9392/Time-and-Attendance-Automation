import { bulkDeleteByCheckboxes, deleteStaleRecordsByPrefix } from '../support/testHelpers';

class CustomerPage {
  visitAdd() {
    cy.visit('/web/index.php/time/addCustomer');
  }

  visitList() {
    cy.intercept('GET', '**/api/v2/time/customers*').as('getCustomers');
    cy.visit('/web/index.php/time/viewCustomers');
    return cy.wait('@getCustomers').then((interception) => {
      cy.get('.oxd-loading-spinner').should('not.exist');
      cy.contains(/Records? Found|No Records Found/).should('be.visible');
      return cy.then(() => interception);
    });
  }

  nameInput() {
    return cy.contains('.oxd-input-group', 'Name').find('input');
  }

  addCustomer(name) {
    if (name) this.nameInput().type(name);
    cy.get('button[type="submit"]').click();
  }

  rowByName(name) {
    return cy.contains('.oxd-table-body .oxd-table-row', name);
  }

  editCustomer(oldName, newName) {
    this.visitList();
    this.rowByName(oldName).find('button').last().click();
    this.nameInput().clear().type(newName);
    cy.get('button[type="submit"]').click();
  }

  deleteCustomer(name) {
    this.visitList();
    this.rowByName(name).find('button').first().click();
    cy.contains('button', 'Yes, Delete').click();
    cy.contains('Successfully Deleted').should('be.visible');
  }

  deleteCustomersByCheckbox(names) {
    this.visitList();
    bulkDeleteByCheckboxes(() => cy.get('.orangehrm-paper-container'), names);
  }

  deleteIfExists(name) {
    this.visitList();
    cy.get('body').then(($body) => {
      const row = [...$body.find('.oxd-table-body .oxd-table-row')]
        .find((element) => element.innerText.includes(name));

      if (row) {
        cy.intercept('DELETE', '**/api/v2/time/customers').as('deleteCustomer');
        cy.intercept('GET', '**/api/v2/time/customers*').as('reloadCustomers');
        cy.wrap(row).find('button').first().click();
        cy.contains('button', 'Yes, Delete').click();
        cy.wait('@deleteCustomer').its('response.statusCode').should('eq', 200);
        cy.contains('Successfully Deleted').should('be.visible');
        cy.wait('@reloadCustomers');
        cy.get('.oxd-loading-spinner').should('not.exist');
      }
    });
  }

  deleteStaleAutomationCustomers(matcher = /^QA_/) {
    return deleteStaleRecordsByPrefix(
      '/web/index.php/api/v2/time/customers?limit=200&offset=0',
      '/web/index.php/api/v2/time/customers',
      matcher,
    );
  }

  assertNotListed(name) {
    this.visitList();
    cy.get('body').then(($body) => {
      const listed = [...$body.find('.oxd-table-body .oxd-table-row')]
        .some((row) => row.innerText.includes(name));
      expect(listed, `Customer "${name}" should not be listed`).to.be.false;
    });
  }
}

export default new CustomerPage();
