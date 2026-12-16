import { bulkDeleteByCheckboxes, deleteStaleRecordsByPrefix } from '../support/testHelpers';

class ProjectPage {
  visitAdd() {
    cy.visit('/web/index.php/time/saveProject');
    cy.location('pathname').should('include', '/time/saveProject');
    cy.get('.oxd-loading-spinner').should('not.exist');
    this.nameInput().should('be.visible');
  }

  visitList() {
    cy.intercept('GET', '**/api/v2/time/projects*').as('getProjects');
    cy.visit('/web/index.php/time/viewProjects');
    cy.wait('@getProjects');
    cy.get('.oxd-loading-spinner').should('not.exist');
    cy.contains(/Records? Found|No Records Found/).should('be.visible');
  }

  nameInput() {
    return cy.contains('.oxd-input-group', 'Name').find('input');
  }

  customerInput() {
    return cy.contains('.oxd-input-group', 'Customer Name').find('input');
  }

  descriptionInput() {
    return cy.contains('.oxd-input-group', 'Description').find('textarea');
  }

  projectAdminInput() {
    return cy.contains('.oxd-input-group', 'Project Admin').find('input');
  }

  _selectAutocomplete(getInput, query, display = query) {
    getInput().click().clear().type(query, { delay: 15 });
    getInput().then(($el) => {
      if ($el.val() !== query) {
        cy.wrap($el).click().clear().type(query, { delay: 15 });
      }
    });
    getInput().should('have.value', query);
    cy.contains('.oxd-autocomplete-option', display, { timeout: 15000 })
      .should('be.visible')
      .click();
  }

  selectCustomer(name) {
    this._selectAutocomplete(() => this.customerInput(), name);
  }

  selectProjectAdmin(query, display) {
    this._selectAutocomplete(() => this.projectAdminInput(), query, display);
  }

  setDescription(text) {
    this.descriptionInput().clear().type(text);
  }

  submit() {
    cy.contains('button', 'Save').click();
  }

  rowByName(name) {
    return cy.contains('.oxd-table-body .oxd-table-row', name);
  }

  searchByCustomer(name) {
    this.visitList();
    this._selectAutocomplete(
      () => cy.contains('.oxd-input-group', 'Customer Name').find('input'),
      name,
    );
    cy.contains('button', 'Search').click();
    cy.get('.oxd-loading-spinner').should('not.exist');
  }

  searchByProject(name) {
    this.visitList();
    this._selectAutocomplete(
      () => cy.contains('.oxd-input-group label', /^Project$/)
        .closest('.oxd-input-group')
        .find('input'),
      name,
    );
    cy.contains('button', 'Search').click();
    cy.get('.oxd-loading-spinner').should('not.exist');
  }

  searchByProjectAdmin(query, display) {
    this.visitList();
    this.selectProjectAdmin(query, display);
    cy.contains('button', 'Search').click();
    cy.get('.oxd-loading-spinner').should('not.exist');
  }

  deleteProjectsByCheckbox(names) {
    this.visitList();
    bulkDeleteByCheckboxes(() => cy.get('.orangehrm-paper-container').last(), names);
  }

  editProject(oldName, newName) {
    this.visitList();
    this.rowByName(oldName).find('button').last().click();
    cy.location('pathname').should('match', /\/time\/saveProject\/\d+$/);
    cy.get('.oxd-loading-spinner').should('not.exist');
    this.nameInput().clear().type(newName);
    this.submit();
  }

  deleteProject(name) {
    this.visitList();
    this.rowByName(name).find('button').first().click();
    cy.contains('button', 'Yes, Delete').click();
    cy.contains('Successfully Deleted').should('be.visible');
  }

  assertNotListed(name) {
    this.visitList();
    cy.get('body').then(($body) => {
      const listed = [...$body.find('.oxd-table-body .oxd-table-row')]
        .some((row) => row.innerText.includes(name));
      expect(listed, `Project "${name}" should not be listed`).to.be.false;
    });
  }

  deleteIfExists(name) {
    this.visitList();
    cy.get('body').then(($body) => {
      const row = [...$body.find('.oxd-table-body .oxd-table-row')]
        .find((element) => element.innerText.includes(name));

      if (row) {
        cy.intercept('DELETE', '**/api/v2/time/projects').as('deleteProject');
        cy.intercept('GET', '**/api/v2/time/projects*').as('reloadProjects');
        cy.wrap(row).find('button').first().click();
        cy.contains('button', 'Yes, Delete').click();
        cy.wait('@deleteProject').its('response.statusCode').should('eq', 200);
        cy.contains('Successfully Deleted').should('be.visible');
        cy.wait('@reloadProjects');
        cy.get('.oxd-loading-spinner').should('not.exist');
      }
    });
  }

  deleteStaleAutomationProjects(matcher = /^QA_/) {
    return deleteStaleRecordsByPrefix(
      '/web/index.php/api/v2/time/projects?limit=200&offset=0',
      '/web/index.php/api/v2/time/projects',
      matcher,
    );
  }
}

export default new ProjectPage();
