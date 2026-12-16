import { bulkDeleteByCheckboxes } from '../support/testHelpers';

class ActivityPage {
  visitProject(projectId) {
    cy.intercept('GET', `**/api/v2/time/project/${projectId}/activities*`).as('getProjectActivities');
    cy.visit(`/web/index.php/time/saveProject/${projectId}`);
    cy.wait('@getProjectActivities', { timeout: 15000 });
    cy.get('.oxd-loading-spinner').should('not.exist');
  }

  activitiesContainer() {
    return cy.get('.orangehrm-paper-container').last();
  }

  openAdd() {
    this.activitiesContainer().contains('button', 'Add').click();
  }

  nameInput() {
    return cy.get('.orangehrm-dialog-modal')
      .contains('.oxd-input-group', 'Name')
      .find('input');
  }

  save() {
    cy.get('.orangehrm-dialog-modal').contains('button', 'Save').click();
  }

  rowByName(name) {
    return this.activitiesContainer()
      .contains('.oxd-table-body .oxd-table-row', name);
  }

  editActivity(oldName, newName) {
    this.rowByName(oldName).find('button').last().click();
    this.nameInput().clear().type(newName);
    this.save();
  }

  deleteActivity(name) {
    this.rowByName(name).find('button').first().click();
    cy.contains('button', 'Yes, Delete').click();
    cy.contains('Successfully Deleted').should('be.visible');
  }

  deleteActivitiesByCheckbox(names) {
    bulkDeleteByCheckboxes(() => this.activitiesContainer(), names);
  }

  deleteIfExists(projectId, name) {
    this.visitProject(projectId);
    this.activitiesContainer().then(($container) => {
      const row = [...$container.find('.oxd-table-body .oxd-table-row')]
        .find((element) => element.innerText.includes(name));

      if (row) {
        cy.wrap(row).find('button').first().click();
        cy.contains('button', 'Yes, Delete').click();
        cy.contains('Successfully Deleted').should('be.visible');
      }
    });
  }
}

export default new ActivityPage();
