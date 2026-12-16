import attendancePage from '../pages/AttendancePage';
import { findTestRow } from '../support/testHelpers';

describe('Time - Attendance and Records', () => {
  let rows;

  before(() => {
    cy.task('readExcel', {
      file: 'cypress/data/time-data.xlsx',
      sheet: 'Attendance',
    }).then((data) => {
      rows = data;
      cy.loginAsAdmin();
      attendancePage.enableTimeEditing();
      attendancePage.clearRecordsForEmployee(rows[0].employeeNumber);
    });
  });

  afterEach(() => {
    cy.loginAsAdmin();
    attendancePage.enableTimeEditing();
    attendancePage.clearRecordsForEmployee(rows[0].employeeNumber);
  });

  it('TC_ATT_001: employee punches in', () => {
    const row = findTestRow(rows, 'TC_ATT_001');

    cy.loginAsEss();
    cy.intercept('POST', '**/api/v2/attendance/**').as('punchIn');
    attendancePage.punchIn({ date: row.date, time: row.inTime, note: row.note });

    cy.wait('@punchIn').its('response.statusCode').should('be.oneOf', [200, 201]);
    cy.contains('Successfully Saved').should('be.visible');
    cy.contains('h6', 'Punch Out').should('be.visible');
    cy.contains('Punched in time').should('be.visible');
  });

  it('TC_ATT_002: employee punches out', () => {
    const punchInRow = findTestRow(rows, 'TC_ATT_001');
    const row = findTestRow(rows, 'TC_ATT_002');

    cy.loginAsEss();
    attendancePage.punchIn({ date: row.date, time: punchInRow.inTime, note: punchInRow.note });
    cy.contains('h6', 'Punch Out').should('be.visible');

    cy.intercept('PUT', '**/api/v2/attendance/**').as('punchOut');
    attendancePage.fillPunchForm({ date: row.date, time: row.outTime, note: row.note });
    cy.get('.oxd-input--error').should('not.exist');
    attendancePage.submitPunchOut();

    cy.wait('@punchOut', { timeout: 15000 }).its('response.statusCode').should('eq', 200);
    cy.contains('Successfully Saved').should('be.visible');
    cy.contains('h6', 'Punch In').should('be.visible');
  });

  it('TC_ATT_003: rejects punch out earlier than punch in', () => {
    const row = findTestRow(rows, 'TC_ATT_003');

    cy.loginAsEss();
    attendancePage.punchIn({ date: row.date, time: row.inTime });
    cy.contains('h6', 'Punch Out').should('be.visible');

    attendancePage.fillPunchForm({ date: row.date, time: row.outTime });
    attendancePage.submitPunchOut();

    cy.contains(row.expected).should('be.visible');
    cy.contains('h6', 'Punch Out').should('be.visible');
  });

  it('TC_ATT_004: calculates attendance duration correctly', () => {
    const row = findTestRow(rows, 'TC_ATT_004');

    cy.loginAsEss();
    attendancePage.punchIn({ date: row.date, time: row.inTime });
    cy.contains('h6', 'Punch Out').should('be.visible');

    attendancePage.fillPunchForm({ date: row.date, time: row.outTime });
    cy.get('.oxd-input--error').should('not.exist');
    attendancePage.submitPunchOut();
    cy.contains('Successfully Saved').should('be.visible');

    attendancePage.searchMyRecords(row.date);
    cy.get('.oxd-table-body .oxd-table-row').first().should('contain.text', row.expected);
  });

  it('TC_ATT_005: rejects overlapping attendance records', () => {
    const row = findTestRow(rows, 'TC_ATT_005');

    cy.loginAsEss();
    attendancePage.punchIn({ date: row.date, time: row.firstIn });
    cy.contains('h6', 'Punch Out').should('be.visible');
    attendancePage.fillPunchForm({ date: row.date, time: row.firstOut });
    cy.get('.oxd-input--error').should('not.exist');
    attendancePage.submitPunchOut();
    cy.contains('Successfully Saved').should('be.visible');

    attendancePage.punchIn({ date: row.date, time: row.overlapIn });
    cy.contains(row.expected).should('be.visible');
    cy.contains('h6', 'Punch In').should('be.visible');
  });

  it('TC_ATT_006: admin configures time-editing setting and controls ESS punch inputs', () => {
    const row = findTestRow(rows, 'TC_ATT_006');

    cy.loginAsAdmin();
    attendancePage.setChangeCurrentTimeToggle(false);
    cy.contains(row.expected).should('be.visible');

    cy.loginAsEss();
    attendancePage.visitPunchIn();
    cy.get('body').should(($body) => {
      expect($body.find('.oxd-date-input input:enabled, .oxd-time-input input:enabled').length).to.eq(0);
    });

    cy.loginAsAdmin();
    attendancePage.setChangeCurrentTimeToggle(true);

    cy.loginAsEss();
    attendancePage.visitPunchIn();
    attendancePage.dateInput().should('be.visible').and('not.be.disabled');
    attendancePage.timeInput().should('be.visible').and('not.be.disabled');
  });

  it('TC_REC_001: employee searches own attendance records by date', () => {
    const row = findTestRow(rows, 'TC_REC_001');

    cy.loginAsEss();
    attendancePage.punchIn({ date: row.date, time: row.inTime });
    cy.contains('h6', 'Punch Out').should('be.visible');
    attendancePage.fillPunchForm({ date: row.date, time: row.outTime });
    cy.get('.oxd-input--error').should('not.exist');
    attendancePage.submitPunchOut();
    cy.contains('Successfully Saved').should('be.visible');

    attendancePage.searchMyRecords(row.date);
    cy.get('.oxd-table-body .oxd-table-row').should('have.length', 1);
    cy.get('.oxd-table-body .oxd-table-row').first().should('contain.text', row.expected);
    cy.contains(`Total Duration (Hours): ${row.expected}`).should('be.visible');
  });

  it('TC_REC_002: admin searches attendance records by employee and date', () => {
    const row = findTestRow(rows, 'TC_REC_002');

    cy.loginAsEss();
    attendancePage.punchIn({ date: row.date, time: row.inTime });
    cy.contains('h6', 'Punch Out').should('be.visible');
    attendancePage.fillPunchForm({ date: row.date, time: row.outTime });
    cy.get('.oxd-input--error').should('not.exist');
    attendancePage.submitPunchOut();
    cy.contains('Successfully Saved').should('be.visible');

    cy.loginAsAdmin();
    attendancePage.searchEmployeeRecords(row.employeeQuery, row.employeeDisplay, row.date);
    cy.location('search')
      .should('include', `employeeId=${row.employeeNumber}`)
      .and('include', `date=${row.date}`);
    attendancePage.employeeInput().should('contain.value', row.employeeDisplay);
    cy.contains('(1) Record Found').should('be.visible');
    cy.contains(`Total Duration (Hours): ${row.expected}`).should('be.visible');
    cy.get('.oxd-table-body .oxd-table-row')
      .first()
      .should('contain.text', row.date)
      .and('contain.text', row.expected);
  });

  it('TC_REC_003: shows no records message for a date with no records', () => {
    const row = findTestRow(rows, 'TC_REC_003');

    cy.loginAsEss();
    attendancePage.searchMyRecords(row.emptyDate);
    cy.contains(row.expected).should('be.visible');
  });

  it('TC_REC_004: admin views all employee records for date and deletes a record via UI', () => {
    const row = findTestRow(rows, 'TC_REC_004');

    cy.loginAsEss();
    attendancePage.punchIn({ date: row.date, time: row.inTime });
    cy.contains('h6', 'Punch Out').should('be.visible');
    attendancePage.fillPunchForm({ date: row.date, time: row.outTime });
    cy.get('.oxd-input--error').should('not.exist');
    attendancePage.submitPunchOut();
    cy.contains('Successfully Saved').should('be.visible');

    cy.loginAsAdmin();
    attendancePage.searchEmployeeRecords(null, null, row.date);
    cy.get('.oxd-table-body .oxd-table-row').should('contain.text', row.employeeDisplay);

    attendancePage.searchEmployeeRecords(row.employeeQuery, row.employeeDisplay, row.date);
    attendancePage.deleteFirstRecord();
    cy.contains(row.expected).should('be.visible');
  });

  it('TC_REC_005: admin edits employee attendance record and deletes it via checkbox', () => {
    const row = findTestRow(rows, 'TC_REC_005');

    cy.loginAsEss();
    attendancePage.punchIn({ date: row.date, time: row.inTime });
    cy.contains('h6', 'Punch Out').should('be.visible');
    attendancePage.fillPunchForm({ date: row.date, time: row.outTime });
    cy.get('.oxd-input--error').should('not.exist');
    attendancePage.submitPunchOut();
    cy.contains('Successfully Saved').should('be.visible');

    cy.loginAsAdmin();
    attendancePage.searchEmployeeRecords(row.employeeQuery, row.employeeDisplay, row.date);
    attendancePage.editFirstRecord({
      punchOutTime: row.editedOutTime,
      punchOutNote: row.editedNote,
    });

    cy.get('.oxd-loading-spinner').should('not.exist');
    cy.get('.oxd-table-body .oxd-table-row').first()
      .should('contain.text', row.expectedDuration)
      .and('contain.text', row.editedNote);

    attendancePage.deleteRecordByCheckbox(row.expectedDuration);
    cy.contains('No Records Found').should('be.visible');
  });
});
