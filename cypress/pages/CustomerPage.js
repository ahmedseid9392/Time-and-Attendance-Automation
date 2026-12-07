class CustomerPage {
  visitAdd() {
    cy.visit('/web/index.php/time/addCustomer');
  }

  visitList() {
    cy.visit('/web/index.php/time/viewCustomers');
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

  deleteIfExists(name) {
    this.visitList();
    cy.get('body').then(($body) => {
      const row = [...$body.find('.oxd-table-body .oxd-table-row')]
        .find((element) => element.innerText.includes(name));

      if (row) {
        cy.wrap(row).find('button').first().click();
        cy.contains('button', 'Yes, Delete').click();
        cy.contains('Successfully Deleted').should('be.visible');
      }
    });
  }

  deleteStaleAutomationCustomers() {
    this.visitList();
    cy.get('body').then(($body) => {
      const names = [...$body.find('.oxd-table-body .oxd-table-row')]
        .map((row) => row.innerText.match(/QA_[A-Za-z0-9_]+/))
        .filter(Boolean)
        .map(([name]) => name);

      names.forEach((name) => this.deleteIfExists(name));
    });
    this.visitList();
    cy.get('body').should(($body) => {
      const stale = [...$body.find('.oxd-table-body .oxd-table-row')]
        .some((row) => /QA_[A-Za-z0-9_]+/.test(row.innerText));
      expect(stale, 'No stale QA automation customers remain').to.be.false;
    });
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
