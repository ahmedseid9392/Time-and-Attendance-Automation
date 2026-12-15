import attendancePage from '../pages/AttendancePage';
import { findTestRow } from '../support/testHelpers';

const ESS_EMP_NUMBER = 2;
const ESS_QUERY = 'John';
const ESS_DISPLAY = 'John';
const CONTROLLED_DATE = '2026-12-01';

describe('Time - Attendance and Records', () => {
  let rows;

  const resetAttendanceRecords = () => {
    cy.loginAsAdmin();
    return attendancePage.clearRecordsForEmployee(ESS_EMP_NUMBER);
  };

  before(() => {
    cy.task('readExcel', {
      file: 'cypress/data/time-data.xlsx',
      sheet: 'Attendance',
    }).then((data) => {
      rows = data;
    });

    cy.loginAsAdmin();
    attendancePage.enableTimeEditing();
    attendancePage.clearRecordsForEmployee(ESS_EMP_NUMBER);
  });

  afterEach(() => {
    resetAttendanceRecords();
  });

  it('TC_ATT_001: employee punches in', () => {
    const row = findTestRow(rows, 'TC_ATT_001');

    cy.loginAsEss();
    cy.intercept('POST', '**/api/v2/attendance/**').as('punchIn');
    attendancePage.punchIn({ date: CONTROLLED_DATE, time: row.inTime, note: row.note });

    cy.wait('@punchIn').its('response.statusCode').should('be.oneOf', [200, 201]);
    cy.contains('Successfully Saved').should('be.visible');
    cy.contains('h6', 'Punch Out').should('be.visible');
    cy.contains('Punched in time').should('be.visible');
  });

  it('TC_ATT_002: employee punches out', () => {
    const punchInRow = findTestRow(rows, 'TC_ATT_001');
    const row = findTestRow(rows, 'TC_ATT_002');

    cy.loginAsEss();
    attendancePage.punchIn({ date: CONTROLLED_DATE, time: punchInRow.inTime, note: punchInRow.note });
    cy.contains('h6', 'Punch Out').should('be.visible');

    cy.intercept('PUT', '**/api/v2/attendance/**').as('punchOut');
    attendancePage.fillPunchForm({ date: CONTROLLED_DATE, time: row.outTime, note: row.note });
    attendancePage.submitPunchOut();

    cy.wait('@punchOut').its('response.statusCode').should('eq', 200);
    cy.contains('Successfully Saved').should('be.visible');
    cy.contains('h6', 'Punch In').should('be.visible');
  });

  it('TC_ATT_003: rejects punch out earlier than punch in', () => {
    const row = findTestRow(rows, 'TC_ATT_003');

    cy.loginAsEss();
    attendancePage.punchIn({ date: CONTROLLED_DATE, time: row.inTime });
    cy.contains('h6', 'Punch Out').should('be.visible');

    attendancePage.fillPunchForm({ date: CONTROLLED_DATE, time: row.outTime });
    attendancePage.submitPunchOut();

    cy.contains(row.expected).should('be.visible');
    cy.contains('h6', 'Punch Out').should('be.visible');
  });

  it('TC_ATT_004: calculates attendance duration correctly', () => {
    const row = findTestRow(rows, 'TC_ATT_004');

    cy.loginAsEss();
    attendancePage.punchIn({ date: CONTROLLED_DATE, time: row.inTime });
    cy.contains('h6', 'Punch Out').should('be.visible');

    attendancePage.fillPunchForm({ date: CONTROLLED_DATE, time: row.outTime });
    attendancePage.submitPunchOut();
    cy.contains('Successfully Saved').should('be.visible');

    attendancePage.searchMyRecords(CONTROLLED_DATE);
    cy.get('.oxd-table-body .oxd-table-row').first().should('contain.text', row.expected);
  });

  it('TC_ATT_005: rejects overlapping attendance records', () => {
    const row = findTestRow(rows, 'TC_ATT_005');

    cy.loginAsEss();
    attendancePage.punchIn({ date: CONTROLLED_DATE, time: row.firstIn });
    cy.contains('h6', 'Punch Out').should('be.visible');
    attendancePage.fillPunchForm({ date: CONTROLLED_DATE, time: row.firstOut });
    attendancePage.submitPunchOut();
    cy.contains('Successfully Saved').should('be.visible');

    attendancePage.punchIn({ date: CONTROLLED_DATE, time: row.overlapIn });
    cy.contains(row.expected).should('be.visible');
    cy.contains('h6', 'Punch In').should('be.visible');
  });

  it('TC_REC_001: employee searches own attendance records by date', () => {
    const row = findTestRow(rows, 'TC_REC_001');

    cy.loginAsEss();
    attendancePage.punchIn({ date: CONTROLLED_DATE, time: row.inTime });
    cy.contains('h6', 'Punch Out').should('be.visible');
    attendancePage.fillPunchForm({ date: CONTROLLED_DATE, time: row.outTime });
    attendancePage.submitPunchOut();
    cy.contains('Successfully Saved').should('be.visible');

    attendancePage.searchMyRecords(CONTROLLED_DATE);
    cy.get('.oxd-table-body .oxd-table-row').should('have.length', 1);
    cy.get('.oxd-table-body .oxd-table-row').first().should('contain.text', row.expected);
    cy.contains(`Total Duration (Hours): ${row.expected}`).should('be.visible');
  });

  it('TC_REC_002: admin searches attendance records by employee and date', () => {
    const row = findTestRow(rows, 'TC_REC_002');

    cy.loginAsEss();
    attendancePage.punchIn({ date: CONTROLLED_DATE, time: row.inTime });
    cy.contains('h6', 'Punch Out').should('be.visible');
    attendancePage.fillPunchForm({ date: CONTROLLED_DATE, time: row.outTime });
    attendancePage.submitPunchOut();
    cy.contains('Successfully Saved').should('be.visible');

    cy.loginAsAdmin();
    attendancePage.searchEmployeeRecords(ESS_QUERY, ESS_DISPLAY, CONTROLLED_DATE);
    cy.location('search')
      .should('include', `employeeId=${ESS_EMP_NUMBER}`)
      .and('include', `date=${CONTROLLED_DATE}`);
    attendancePage.employeeInput().should('contain.value', ESS_DISPLAY);
    cy.contains('(1) Record Found').should('be.visible');
    cy.contains(`Total Duration (Hours): ${row.expected}`).should('be.visible');
    cy.get('.oxd-table-body .oxd-table-row')
      .first()
      .should('contain.text', CONTROLLED_DATE)
      .and('contain.text', row.expected);
  });

  it('TC_REC_003: shows no records message for a date with no records', () => {
    const row = findTestRow(rows, 'TC_REC_003');

    cy.loginAsEss();
    attendancePage.searchMyRecords(row.emptyDate);
    cy.contains(row.expected).should('be.visible');
  });
});
