class ActivityPage {
  visitProject(projectId) {
    cy.visit(`/web/index.php/time/saveProject/${projectId}`);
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

  deleteIfExists(projectId, name) {
    this.visitProject(projectId);
    this.activitiesContainer().find('.oxd-table-body').then(($table) => {
      const row = [...$table.find('.oxd-table-row')]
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
