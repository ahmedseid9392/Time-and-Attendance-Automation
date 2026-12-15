class ReportPage {
  visitProjectReport() {
    cy.visit('/web/index.php/time/displayProjectReportCriteria');
    this.waitForLoaded();
  }

  visitEmployeeReport() {
    cy.visit('/web/index.php/time/displayEmployeeReportCriteria');
    this.waitForLoaded();
  }

  visitAttendanceSummaryReport() {
    cy.visit('/web/index.php/time/displayAttendanceSummaryReportCriteria');
    this.waitForLoaded();
  }

  waitForLoaded() {
    cy.get('.oxd-loading-spinner').should('not.exist');
  }

  projectInput() {
    return cy.contains('.oxd-input-group', 'Project Name').find('input');
  }

  employeeInput() {
    return cy.contains('.oxd-input-group', 'Employee Name').find('input');
  }

  fromDateInput() {
    return cy.get('.oxd-date-input input').eq(0);
  }

  toDateInput() {
    return cy.get('.oxd-date-input input').eq(1);
  }

  approvedOnlySwitch() {
    return cy.get('.oxd-switch-input').first();
  }

  selectProject(project) {
    this.projectInput().clear().type(project);
    cy.contains('.oxd-autocomplete-option', project).click();
  }

  selectEmployee(query, display) {
    this.employeeInput().clear().type(query);
    cy.contains('.oxd-autocomplete-option', display).click();
  }

  setDateRange(fromDate, toDate) {
    if (fromDate) {
      this.fromDateInput().click().clear().type(fromDate);
      cy.get('.oxd-text--h6').first().click({ force: true });
    }
    if (toDate) {
      this.toDateInput().click().clear().type(toDate);
      cy.get('.oxd-text--h6').first().click({ force: true });
    }
  }

  toggleApprovedOnly() {
    this.approvedOnlySwitch().click({ force: true });
  }

  view() {
    cy.contains('button[type="submit"]', 'View').click();
    this.waitForLoaded();
  }
}

export default new ReportPage();
