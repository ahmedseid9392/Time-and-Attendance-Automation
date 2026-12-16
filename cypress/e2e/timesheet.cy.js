import activityPage from '../pages/ActivityPage';
import customerPage from '../pages/CustomerPage';
import projectPage from '../pages/ProjectPage';
import timesheetPage from '../pages/TimesheetPage';
import {
  addActivity,
  buildNameMatcher,
  createCustomerProjectActivity,
  findTestRow,
} from '../support/testHelpers';

describe('Time - My Timesheets', () => {
  let rows;
  let projectNames;
  let customerNames;
  let activityNames;
  let projectIds;
  let activeWeekStart;

  const createProjectActivity = (row) => createCustomerProjectActivity(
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
  );

  const prepareUnusedWeek = () => {
    cy.loginAsEss();
    return timesheetPage.findUnusedWeekStartDate().then((startDate) => {
      activeWeekStart = startDate;
      return startDate;
    });
  };

  before(() => {
    cy.task('readExcel', {
      file: 'cypress/data/time-data.xlsx',
      sheet: 'Timesheets',
    }).then((data) => {
      rows = data;
      const tsRows = data.filter((entry) => String(entry.testId).startsWith('TC_TS_'));
      cy.loginAsAdmin();
      projectPage.deleteStaleAutomationProjects(buildNameMatcher(tsRows.map((entry) => entry.projectName)));
      customerPage.deleteStaleAutomationCustomers(buildNameMatcher(tsRows.map((entry) => entry.customerName)));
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

  it('TC_TS_001: saves hours for a project activity and persists after reload', () => {
    const row = findTestRow(rows, 'TC_TS_001');

    createProjectActivity(row).then(({ project, activity }) => {
      prepareUnusedWeek().then((weekStart) => {
        timesheetPage.openEditMyTimesheet(weekStart);
        timesheetPage.setupRow({ project, activity, hoursMap: { 0: row.hoursDay1 } });
        timesheetPage.save();

        cy.contains('Successfully Saved').should('be.visible');
        cy.location('pathname').should('include', '/time/viewMyTimesheet');
        timesheetPage.waitForLoaded();
        cy.reload();
        timesheetPage.waitForLoaded();

        cy.get('.orangehrm-timesheet-table').should('contain.text', project)
          .and('contain.text', activity)
          .and('contain.text', row.expected);
      });
    });
  });

  it('TC_TS_002: accepts 24 hours in a single day', () => {
    const row = findTestRow(rows, 'TC_TS_002');
    const secondActivity = row.secondActivityName;
    activityNames.push(secondActivity);

    createProjectActivity(row).then(({ project, activity, projectId }) => {
      addActivity(projectId, secondActivity).then(() => {
        prepareUnusedWeek().then((weekStart) => {
          timesheetPage.openEditMyTimesheet(weekStart);
          timesheetPage.setupRow({ project, activity, hoursMap: { 0: row.hoursRow1 }, rowIndex: 0 });
          timesheetPage.addRow();
          timesheetPage.setupRow({
            project,
            activity: secondActivity,
            hoursMap: { 0: row.hoursRow2 },
            rowIndex: 1,
          });
          timesheetPage.save();

          cy.contains('Successfully Saved').should('be.visible');
          cy.location('pathname').should('include', '/time/viewMyTimesheet');
          timesheetPage.waitForLoaded();
          timesheetPage.weeklyTotalCell().should('contain.text', row.expected);
        });
      });
    });
  });

  it('TC_TS_003: rejects more than 24 hours in a single day', () => {
    const row = findTestRow(rows, 'TC_TS_003');

    createProjectActivity(row).then(({ project, activity }) => {
      prepareUnusedWeek().then((weekStart) => {
        timesheetPage.openEditMyTimesheet(weekStart);
        timesheetPage.setupRow({ project, activity, hoursMap: { 0: row.hoursDay1 } });
        timesheetPage.save();

        cy.contains(row.expected).should('be.visible');
        cy.location('pathname').should('include', '/time/editTimesheet');
      });
    });
  });

  it('TC_TS_004: rejects non-numeric hours', () => {
    const row = findTestRow(rows, 'TC_TS_004');

    createProjectActivity(row).then(({ project, activity }) => {
      prepareUnusedWeek().then((weekStart) => {
        timesheetPage.openEditMyTimesheet(weekStart);
        timesheetPage.setupRow({ project, activity, hoursMap: { 0: row.hoursDay1 } });
        timesheetPage.save();

        cy.contains(row.expected).should('be.visible');
        cy.location('pathname').should('include', '/time/editTimesheet');
      });
    });
  });

  it('TC_TS_005: calculates weekly total as sum of entered days', () => {
    const row = findTestRow(rows, 'TC_TS_005');

    createProjectActivity(row).then(({ project, activity }) => {
      prepareUnusedWeek().then((weekStart) => {
        timesheetPage.openEditMyTimesheet(weekStart);
        timesheetPage.setupRow({
          project,
          activity,
          hoursMap: { 0: row.hoursDay1, 1: row.hoursDay2, 2: row.hoursDay3 },
        });
        timesheetPage.save();

        cy.contains('Successfully Saved').should('be.visible');
        cy.location('pathname').should('include', '/time/viewMyTimesheet');
        timesheetPage.waitForLoaded();
        timesheetPage.weeklyTotalCell().should('contain.text', row.expected);
      });
    });
  });

  it('TC_TS_006: employee submits timesheet', () => {
    const row = findTestRow(rows, 'TC_TS_006');

    createProjectActivity(row).then(({ project, activity }) => {
      prepareUnusedWeek().then((weekStart) => {
        timesheetPage.openEditMyTimesheet(weekStart);
        timesheetPage.setupRow({ project, activity, hoursMap: { 0: row.hoursDay1 } });
        timesheetPage.save();
        cy.contains('Successfully Saved').should('be.visible');
        cy.location('pathname').should('include', '/time/viewMyTimesheet');
        timesheetPage.waitForLoaded();

        timesheetPage.submit();
        timesheetPage.statusText().should('contain.text', row.expected);
      });
    });
  });
});
