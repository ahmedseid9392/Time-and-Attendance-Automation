class ProjectPage {
  visitAdd() {
    cy.visit('/web/index.php/time/saveProject');
  }

  visitList() {
    cy.visit('/web/index.php/time/viewProjects');
  }

  nameInput() {
    return cy.contains('.oxd-input-group', 'Name').find('input');
  }

  customerInput() {
    return cy.contains('.oxd-input-group', 'Customer Name').find('input');
  }

  selectCustomer(name) {
    this.customerInput().clear().type(name);
    cy.contains('.oxd-autocomplete-option', name).click();
  }

  submit() {
    cy.contains('button', 'Save').click();
  }

  rowByName(name) {
    return cy.contains('.oxd-table-body .oxd-table-row', name);
  }

  searchByCustomer(name) {
    this.visitList();
    cy.contains('.oxd-input-group', 'Customer Name').find('input').type(name);
    cy.contains('.oxd-autocomplete-option', name).click();
    cy.contains('button', 'Search').click();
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

  deleteStaleAutomationProjects() {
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
      expect(stale, 'No stale QA automation projects remain').to.be.false;
    });
  }
}

export default new ProjectPage();
