import { bulkDeleteByCheckboxes } from '../support/testHelpers';

const to24HourTime = (timeStr) => {
  const match = String(timeStr || '').trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return String(timeStr || '').trim();
  let hours = Number(match[1]);
  const minutes = match[2];
  const period = match[3].toUpperCase();
  if (period === 'PM' && hours !== 12) hours += 12;
  if (period === 'AM' && hours === 12) hours = 0;
  return `${String(hours).padStart(2, '0')}:${minutes}`;
};

class AttendancePage {
  visitConfigure() {
    cy.intercept('GET', '**/api/v2/attendance/configs').as('getAttendanceConfig');
    cy.visit('/web/index.php/attendance/configure');
    cy.wait('@getAttendanceConfig').its('response.statusCode').should('eq', 200);
    cy.get('.oxd-loading-spinner').should('not.exist');
  }

  setChangeCurrentTimeToggle(enabled) {
    this.visitConfigure();
    cy.get('input[type="checkbox"]').eq(0).then(($checkbox) => {
      const isChecked = $checkbox.prop('checked');
      if (isChecked !== enabled) {
        cy.wrap($checkbox).click({ force: true });
      }
    });
    cy.intercept('PUT', '**/api/v2/attendance/configs').as('saveAttendanceConfig');
    cy.contains('button[type="submit"]', 'Save').click();
    cy.wait('@saveAttendanceConfig').its('response.statusCode').should('eq', 200);
    cy.contains('Successfully Saved').should('be.visible');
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

  blurForm() {
    cy.get('.oxd-text--h6').first().click({ force: true });
  }

  setDate(date) {
    if (!date) return;
    this.dateInput().click().clear().type(date);
    this.blurForm();
    this.dateInput().should('have.value', date);
  }

  setTime(time) {
    if (!time) return;
    this.timeInput().click().clear().type(time, { delay: 25 });
    this.blurForm();
    this.timeInput().then(($el) => {
      if ($el.val() !== time) {
        cy.wrap($el).click().clear().type(time, { delay: 25 });
        this.blurForm();
      }
    });
    this.timeInput().should('have.value', time);
  }

  fillPunchForm({ date, time, note } = {}) {
    cy.get('.oxd-loading-spinner').should('not.exist');
    this.dateInput().should('not.have.value', '');
    this.timeInput().should('not.have.value', '');

    this.dateInput().invoke('val').then((currentDate) => {
      this.timeInput().invoke('val').then((currentTime) => {
        const expectedDate = date || currentDate;
        const expectedTime24 = to24HourTime(time || currentTime);
        const willChange = (date && currentDate !== date) || (time && currentTime !== time);

        if (willChange) {
          cy.intercept('GET', '**/api/v2/attendance/*/overlaps*', (req) => {
            if (req.query?.date === expectedDate && req.query?.time === expectedTime24) {
              req.alias = 'finalOverlaps';
            }
          });
        }

        // Set time first because OrangeHRM keys <date-input> on attendanceRecord.time.
        if (time) this.setTime(time);
        if (date) this.setDate(date);
        if (note) {
          this.noteInput().clear().type(note);
          this.blurForm();
        }

        if (willChange) {
          cy.wait('@finalOverlaps', { timeout: 15000 });
        }
      });
    });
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
    if (employeeQuery && employeeDisplay) {
      this.employeeInput().clear().type(employeeQuery);
      cy.contains('.oxd-autocomplete-option', employeeDisplay).click();
    }
    this.setDate(date);
    cy.contains('button[type="submit"]', 'View').click();
    cy.get('.oxd-loading-spinner').should('not.exist');
  }

  deleteFirstRecord() {
    cy.get('.oxd-table-body .oxd-table-row').first().find('button').first().click();
    cy.contains('button', 'Yes, Delete').click();
    cy.contains('Successfully Deleted').should('be.visible');
  }

  editFirstRecord({ punchOutTime, punchOutNote } = {}) {
    cy.get('.oxd-table-body .oxd-table-row').first().find('button').last().click();
    cy.location('pathname').should('include', '/attendance/editEmployeeAttendanceRecord');
    cy.get('.oxd-loading-spinner').should('not.exist');
    if (punchOutTime) {
      cy.get('.oxd-time-input input').eq(1).click().clear().type(punchOutTime);
      this.blurForm();
    }
    if (punchOutNote) {
      cy.get('textarea.oxd-textarea').eq(1).clear().type(punchOutNote);
    }
    cy.contains('button[type="submit"]', 'Save').click();
    cy.contains('Successfully Updated').should('be.visible');
    cy.location('pathname').should('include', '/attendance/viewAttendanceRecord');
  }

  deleteRecordByCheckbox(rowText) {
    bulkDeleteByCheckboxes(() => cy.get('.orangehrm-paper-container').last(), [rowText]);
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
