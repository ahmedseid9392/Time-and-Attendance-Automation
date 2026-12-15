class AttendancePage {
  visitConfigure() {
    cy.visit('/web/index.php/attendance/configure');
  }

  visitPunchIn() {
    cy.visit('/web/index.php/attendance/punchIn');
  }

  visitPunchOut() {
    cy.visit('/web/index.php/attendance/punchOut');
  }

  visitMyRecords() {
    cy.visit('/web/index.php/attendance/viewMyAttendanceRecord');
  }

  visitEmployeeRecords() {
    cy.visit('/web/index.php/attendance/viewAttendanceRecord');
  }

  enableTimeEditing() {
    return cy.request('PUT', '/web/index.php/api/v2/attendance/configs', {
      canUserChangeCurrentTime: true,
      canUserModifyAttendance: true,
      canSupervisorModifyAttendance: true,
    }).its('status').should('eq', 200);
  }

  dateInput() {
    return cy.contains('.oxd-input-group', 'Date').find('input');
  }

  timeInput() {
    return cy.contains('.oxd-input-group', 'Time').find('input');
  }

  noteInput() {
    return cy.contains('.oxd-input-group label', /^Note$/)
      .closest('.oxd-input-group')
      .find('textarea');
  }

  employeeInput() {
    return cy.contains('.oxd-input-group', 'Employee Name').find('input');
  }

  setDate(date) {
    if (!date) return;
    this.dateInput().click().clear().type(date);
    cy.get('.oxd-text--h6').first().click({ force: true });
  }

  setTime(time) {
    if (!time) return;
    this.timeInput().click().clear().type(time);
    cy.get('.oxd-text--h6').first().click({ force: true });
  }

  fillPunchForm({ date, time, note } = {}) {
    this.setDate(date);
    this.setTime(time);
    if (note) {
      this.noteInput().clear().type(note);
    }
  }

  submitPunchIn() {
    cy.contains('button[type="submit"]', 'In').click();
  }

  submitPunchOut() {
    cy.contains('button[type="submit"]', 'Out').click();
  }

  punchIn(options = {}) {
    this.visitPunchIn();
    this.dateInput().should('be.visible');
    this.fillPunchForm(options);
    this.submitPunchIn();
  }

  punchOut(options = {}) {
    this.visitPunchOut();
    this.dateInput().should('be.visible');
    this.fillPunchForm(options);
    this.submitPunchOut();
  }

  searchMyRecords(date) {
    this.visitMyRecords();
    this.setDate(date);
    cy.contains('button[type="submit"]', 'View').click();
  }

  searchEmployeeRecords(employeeQuery, employeeDisplay, date) {
    this.visitEmployeeRecords();
    this.employeeInput().clear().type(employeeQuery);
    cy.contains('.oxd-autocomplete-option', employeeDisplay).click();
    this.setDate(date);
    cy.contains('button[type="submit"]', 'View').click();
  }

  clearRecordsForEmployee(empNumber) {
    return cy.request({
      method: 'GET',
      url: `/web/index.php/api/v2/attendance/employees/${empNumber}/records?fromDate=2020-01-01&toDate=2030-12-31&limit=50&offset=0`,
    }).then((response) => {
      const ids = (response.body?.data || []).map((record) => record.id).filter(Boolean);
      if (!ids.length) return;

      return cy.request({
        method: 'DELETE',
        url: `/web/index.php/api/v2/attendance/employees/${empNumber}/records`,
        body: { ids },
      }).its('status').should('eq', 200);
    });
  }
}

export default new AttendancePage();
