import activityPage from '../pages/ActivityPage';
import customerPage from '../pages/CustomerPage';
import projectPage from '../pages/ProjectPage';
import timesheetPage from '../pages/TimesheetPage';
import {
  buildNameMatcher,
  createCustomerProjectActivity,
  findTestRow,
} from '../support/testHelpers';

describe('Time - Timesheet Approvals', () => {
  let rows;
  let projectNames;
  let customerNames;
  let activityNames;
  let projectIds;
  let activeWeekStart;

  const createSubmittedTimesheet = (row, hours) => createCustomerProjectActivity(
    {
      customer: row.customerName,
      project: row.projectName,
      activity: row.activityName,
    },
    {
      customerNames,
      projectNames,
      activityNames,
      projectIds,
    },
  ).then(({ project, activity }) => {
    cy.loginAsEss();
    return timesheetPage.findUnusedWeekStartDate().then((weekStart) => {
      activeWeekStart = weekStart;
      timesheetPage.openEditMyTimesheet(weekStart);
      timesheetPage.setupRow({ project, activity, hoursMap: { 0: hours } });
      timesheetPage.save();
      cy.contains('Successfully Saved').should('be.visible');
      cy.location('pathname').should('include', '/time/viewMyTimesheet');
      timesheetPage.waitForLoaded();
      timesheetPage.submit();
      return timesheetPage.statusText()
        .should('contain.text', 'Submitted')
        .then(() => ({ weekStart, project, activity }));
    });
  });

  before(() => {
    cy.task('readExcel', {
      file: 'cypress/data/time-data.xlsx',
      sheet: 'Timesheets',
    }).then((data) => {
      rows = data;
      const aprRows = data.filter((entry) => String(entry.testId).startsWith('TC_APR_'));
      cy.loginAsAdmin();
      projectPage.deleteStaleAutomationProjects(buildNameMatcher(aprRows.map((entry) => entry.projectName)));
      customerPage.deleteStaleAutomationCustomers(buildNameMatcher(aprRows.map((entry) => entry.customerName)));
    });
  });

  beforeEach(() => {
    projectNames = [];
    customerNames = [];
    activityNames = [];
    projectIds = [];
    activeWeekStart = null;
  });

  afterEach(() => {
    if (activeWeekStart) {
      cy.loginAsEss();
      timesheetPage.clearTimesheetEntriesByWeek(activeWeekStart, { resetIfApproved: true });
    }

    if (!projectIds.length && !projectNames.length && !customerNames.length) return;

    cy.loginAsAdmin();
    projectIds.forEach((id) => {
      [...new Set(activityNames)].reverse()
        .forEach((name) => activityPage.deleteIfExists(id, name));
    });
    [...new Set(projectNames)].reverse().forEach((name) => projectPage.deleteIfExists(name));
    [...new Set(customerNames)].reverse().forEach((name) => customerPage.deleteIfExists(name));
  });

  it('TC_APR_001: admin approves a submitted timesheet', () => {
    const row = findTestRow(rows, 'TC_APR_001');

    createSubmittedTimesheet(row, row.hoursDay1).then(({ weekStart }) => {
      cy.loginAsAdmin();
      timesheetPage.visitEmployeeTimesheet(row.employeeNumber, weekStart);
      timesheetPage.approve(row.comment);

      cy.contains('Timesheet Approved').should('be.visible');
      timesheetPage.statusText().should('contain.text', row.expected);
    });
  });

  it('TC_APR_002: admin rejects a submitted timesheet', () => {
    const row = findTestRow(rows, 'TC_APR_002');

    createSubmittedTimesheet(row, row.hoursDay1).then(({ weekStart }) => {
      cy.loginAsAdmin();
      timesheetPage.visitEmployeeTimesheet(row.employeeNumber, weekStart);
      timesheetPage.reject(row.comment);

      cy.contains('Timesheet Rejected').should('be.visible');
      timesheetPage.statusText().should('contain.text', row.expected);
    });
  });

  it('TC_APR_003: employee corrects and resubmits a rejected timesheet', () => {
    const row = findTestRow(rows, 'TC_APR_003');

    createSubmittedTimesheet(row, row.initialHours).then(({ weekStart, project, activity }) => {
      cy.loginAsAdmin();
      timesheetPage.visitEmployeeTimesheet(row.employeeNumber, weekStart);
      timesheetPage.reject(row.comment);
      timesheetPage.statusText().should('contain.text', 'Rejected');

      cy.loginAsEss();
      timesheetPage.openEditMyTimesheet(weekStart);
      timesheetPage.enterHours(0, row.correctedHours, 0);
      timesheetPage.save();
      cy.contains('Successfully Saved').should('be.visible');
      cy.location('pathname').should('include', '/time/viewMyTimesheet');
      timesheetPage.waitForLoaded();

      timesheetPage.submit();
      timesheetPage.statusText().should('contain.text', row.expected);
      cy.get('.orangehrm-timesheet-table').should('contain.text', project)
        .and('contain.text', activity)
        .and('contain.text', row.correctedHours);
    });
  });

  it('TC_APR_004: employee cannot edit an approved timesheet', () => {
    const row = findTestRow(rows, 'TC_APR_004');

    createSubmittedTimesheet(row, row.hoursDay1).then(({ weekStart }) => {
      cy.loginAsAdmin();
      timesheetPage.visitEmployeeTimesheet(row.employeeNumber, weekStart);
      timesheetPage.approve(row.comment);
      timesheetPage.statusText().should('contain.text', row.expected);

      cy.loginAsEss();
      timesheetPage.visitMyTimesheet(weekStart);
      timesheetPage.statusText().should('contain.text', row.expected);
      cy.contains('button', 'Edit').should('not.exist');
      cy.contains('button', 'Submit').should('not.exist');
    });
  });

  it('TC_APR_005: approval action is recorded in history', () => {
    const row = findTestRow(rows, 'TC_APR_005');

    createSubmittedTimesheet(row, row.hoursDay1).then(({ weekStart }) => {
      cy.loginAsAdmin();
      timesheetPage.visitEmployeeTimesheet(row.employeeNumber, weekStart);
      timesheetPage.approve(row.comment);
      timesheetPage.statusText().should('contain.text', row.expected);

      cy.contains('Actions Performed on the Timesheet').should('be.visible');
      cy.get('.oxd-table-body').should('contain.text', row.expected)
        .and('contain.text', row.adminDisplay)
        .and('contain.text', row.comment);
    });
  });

  it('TC_APR_006: admin searches Employee Timesheets UI and resets an approved timesheet', () => {
    const row = findTestRow(rows, 'TC_APR_006');

    createSubmittedTimesheet(row, row.hoursDay1).then(({ weekStart }) => {
      cy.loginAsAdmin();
      timesheetPage.searchEmployeeTimesheet(row.employeeQuery, row.employeeDisplay);
      cy.location('pathname').should('include', `/time/viewTimesheet/employeeId/${row.employeeNumber}`);

      timesheetPage.visitEmployeeTimesheet(row.employeeNumber, weekStart);
      timesheetPage.approve(row.comment);
      timesheetPage.statusText().should('contain.text', 'Approved');

      timesheetPage.reset();
      timesheetPage.statusText().should('contain.text', row.expected);
    });
  });
});
