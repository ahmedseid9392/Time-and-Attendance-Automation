import activityPage from '../pages/ActivityPage';
import attendancePage from '../pages/AttendancePage';
import customerPage from '../pages/CustomerPage';
import projectPage from '../pages/ProjectPage';
import reportPage from '../pages/ReportPage';
import timesheetPage from '../pages/TimesheetPage';
import {
  createCustomerProjectActivity,
  findTestRow,
} from '../support/testHelpers';

const ESS_EMP_NUMBER = 2;
const ESS_QUERY = 'John';
const ESS_DISPLAY = 'John';
const ATTENDANCE_REPORT_DATE = '2026-12-01';

const addDays = (dateStr, days) => {
  const dt = new Date(`${dateStr}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
};

describe('Time - Reports', () => {
  let rows;
  let projectNames;
  let customerNames;
  let activityNames;
  let projectIds;
  let activeWeeks;
  let cleanupAttendance;

  const createTimesheetHours = ({
    project,
    activity,
    hoursMap,
    submit = false,
    approve = false,
  }) => {
    cy.loginAsEss();
    return timesheetPage.findUnusedWeekStartDate().then((weekStart) => {
      activeWeeks.push(weekStart);
      timesheetPage.openEditMyTimesheet(weekStart);
      timesheetPage.setupRow({ project, activity, hoursMap });
      timesheetPage.save();
      cy.contains('Successfully Saved')
      cy.location('pathname').should('include', '/time/viewMyTimesheet');
      timesheetPage.waitForLoaded();

      if (submit || approve) {
        timesheetPage.submit();
        timesheetPage.statusText().should('contain.text', 'Submitted');
      }

      if (approve) {
        cy.loginAsAdmin();
        timesheetPage.visitEmployeeTimesheet(ESS_EMP_NUMBER, weekStart);
        timesheetPage.approve('Approved for report verification');
        timesheetPage.statusText().should('contain.text', 'Approved');
      }

      return cy.then(() => weekStart);
    });
  };

  before(() => {
    cy.task('readExcel', {
      file: 'cypress/data/time-data.xlsx',
      sheet: 'Reports',
    }).then((data) => {
      rows = data;
    });

    cy.loginAsAdmin();
    projectPage.deleteStaleAutomationProjects();
    customerPage.deleteStaleAutomationCustomers();
  });

  beforeEach(() => {
    projectNames = [];
    customerNames = [];
    activityNames = [];
    projectIds = [];
    activeWeeks = [];
    cleanupAttendance = false;
  });

  afterEach(() => {
    if (cleanupAttendance) {
      cy.loginAsAdmin();
      attendancePage.clearRecordsForEmployee(ESS_EMP_NUMBER);
    }

    if (activeWeeks.length) {
      cy.wrap(activeWeeks).each((weekStart) => {
        cy.loginAsEss();
        return timesheetPage.clearTimesheetEntriesByWeek(weekStart, { resetIfApproved: true });
      });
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

  it('TC_RPT_001: generates report by project showing activities and hours', () => {
    const row = findTestRow(rows, 'TC_RPT_001');

    createCustomerProjectActivity('TC_RPT_001', {
      customerNames,
      projectNames,
      activityNames,
      projectIds,
    }).then(({ project, activity }) => {
      createTimesheetHours({
        project,
        activity,
        hoursMap: { 0: row.hoursDay1 },
      }).then((weekStart) => {
        cy.loginAsAdmin();
        reportPage.visitProjectReport();
        reportPage.selectProject(project);
        reportPage.setDateRange(weekStart, addDays(weekStart, 6));
        reportPage.view();

        cy.get('.rgRow')
          .should('contain.text', activity)
          .and('contain.text', row.expected);
        cy.contains(`Total Duration (Hours): ${row.expected}`).should('be.visible');
      });
    });
  });

  it('TC_RPT_002: generates report by employee showing employee hours', () => {
    const row = findTestRow(rows, 'TC_RPT_002');

    createCustomerProjectActivity('TC_RPT_002', {
      customerNames,
      projectNames,
      activityNames,
      projectIds,
    }).then(({ project, activity }) => {
      createTimesheetHours({
        project,
        activity,
        hoursMap: { 0: row.hoursDay1 },
      }).then((weekStart) => {
        cy.loginAsAdmin();
        reportPage.visitEmployeeReport();
        reportPage.selectEmployee(ESS_QUERY, ESS_DISPLAY);
        reportPage.setDateRange(weekStart, addDays(weekStart, 6));
        reportPage.view();

        cy.get('.rgRow')
          .should('contain.text', project)
          .and('contain.text', activity)
          .and('contain.text', row.expected);
        cy.contains(`Total Duration (Hours): ${row.expected}`).should('be.visible');
      });
    });
  });

  it('TC_RPT_003: excludes hours logged outside the selected date range', () => {
    const row = findTestRow(rows, 'TC_RPT_003');

    createCustomerProjectActivity('TC_RPT_003', {
      customerNames,
      projectNames,
      activityNames,
      projectIds,
    }).then(({ project, activity }) => {
      createTimesheetHours({
        project,
        activity,
        hoursMap: { 0: row.inRangeHours, 3: row.outRangeHours },
      }).then((weekStart) => {
        cy.loginAsAdmin();
        reportPage.visitProjectReport();
        reportPage.selectProject(project);
        reportPage.setDateRange(weekStart, weekStart);
        reportPage.view();

        cy.get('.rgRow')
          .should('contain.text', activity)
          .and('contain.text', row.expected);
        cy.contains(`Total Duration (Hours): ${row.expected}`).should('be.visible');
      });
    });
  });

  it('TC_RPT_004: requires mandatory project filter on project report', () => {
    const row = findTestRow(rows, 'TC_RPT_004');

    cy.loginAsAdmin();
    reportPage.visitProjectReport();
    reportPage.view();

    reportPage.projectInput()
      .closest('.oxd-input-group')
      .find('.oxd-input-field-error-message')
      .should('have.text', row.expected);
  });

  it('TC_RPT_005: approved-only report includes only approved hours', () => {
    const row = findTestRow(rows, 'TC_RPT_005');

    createCustomerProjectActivity('TC_RPT_005', {
      customerNames,
      projectNames,
      activityNames,
      projectIds,
    }).then(({ project, activity }) => {
      createTimesheetHours({
        project,
        activity,
        hoursMap: { 0: row.approvedHours },
        submit: true,
        approve: true,
      }).then((approvedWeek) => {
        createTimesheetHours({
          project,
          activity,
          hoursMap: { 0: row.unapprovedHours },
          submit: false,
          approve: false,
        }).then((unapprovedWeek) => {
          const fromDate = approvedWeek < unapprovedWeek ? approvedWeek : unapprovedWeek;
          const toDate = addDays(approvedWeek > unapprovedWeek ? approvedWeek : unapprovedWeek, 6);

          cy.loginAsAdmin();
          reportPage.visitProjectReport();
          reportPage.selectProject(project);
          reportPage.setDateRange(fromDate, toDate);
          reportPage.toggleApprovedOnly();
          reportPage.view();

          cy.get('.rgRow')
            .should('contain.text', activity)
            .and('contain.text', row.expected);
          cy.contains(`Total Duration (Hours): ${row.expected}`).should('be.visible');
        });
      });
    });
  });

  it('TC_RPT_006: generates attendance summary report for employee and date range', () => {
    const row = findTestRow(rows, 'TC_RPT_006');
    cleanupAttendance = true;

    cy.loginAsAdmin();
    attendancePage.enableTimeEditing();
    attendancePage.clearRecordsForEmployee(ESS_EMP_NUMBER);

    cy.loginAsEss();
    attendancePage.punchIn({ date: ATTENDANCE_REPORT_DATE, time: row.inTime });
    cy.contains('h6', 'Punch Out').should('be.visible');
    attendancePage.fillPunchForm({ date: ATTENDANCE_REPORT_DATE, time: row.outTime });
    cy.get('.oxd-input--error').should('not.exist');
    attendancePage.submitPunchOut();
    cy.contains('Successfully Saved').should('be.visible');

    cy.loginAsAdmin();
    reportPage.visitAttendanceSummaryReport();
    reportPage.selectEmployee(ESS_QUERY, ESS_DISPLAY);
    reportPage.setDateRange(ATTENDANCE_REPORT_DATE, ATTENDANCE_REPORT_DATE);
    reportPage.view();

    cy.get('.rgRow')
      .should('contain.text', ESS_DISPLAY)
      .and('contain.text', row.expected);
    cy.contains(`Total Duration (Hours): ${row.expected}`).should('be.visible');

    attendancePage.clearRecordsForEmployee(ESS_EMP_NUMBER);
  });

  it('TC_RPT_007: employee report requires mandatory employee and supports approved-only filter', () => {
    const row = findTestRow(rows, 'TC_RPT_007');

    cy.loginAsAdmin();
    reportPage.visitEmployeeReport();
    reportPage.view();
    reportPage.employeeInput()
      .closest('.oxd-input-group')
      .find('.oxd-input-field-error-message')
      .should('have.text', row.expectedRequired);

    createCustomerProjectActivity('TC_RPT_007', {
      customerNames,
      projectNames,
      activityNames,
      projectIds,
    }).then(({ project, activity }) => {
      createTimesheetHours({
        project,
        activity,
        hoursMap: { 0: row.approvedHours },
        submit: true,
        approve: true,
      }).then((approvedWeek) => {
        createTimesheetHours({
          project,
          activity,
          hoursMap: { 0: row.unapprovedHours },
          submit: false,
          approve: false,
        }).then((unapprovedWeek) => {
          const fromDate = approvedWeek < unapprovedWeek ? approvedWeek : unapprovedWeek;
          const toDate = addDays(approvedWeek > unapprovedWeek ? approvedWeek : unapprovedWeek, 6);

          cy.loginAsAdmin();
          reportPage.visitEmployeeReport();
          reportPage.selectEmployee(ESS_QUERY, ESS_DISPLAY);
          reportPage.setDateRange(fromDate, toDate);
          reportPage.toggleApprovedOnly();
          reportPage.view();

          cy.get('.rgRow')
            .should('contain.text', project)
            .and('contain.text', activity)
            .and('contain.text', row.expected);
          cy.contains(`Total Duration (Hours): ${row.expected}`).should('be.visible');
        });
      });
    });
  });
});
