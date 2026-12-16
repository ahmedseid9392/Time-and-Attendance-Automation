import activityPage from '../pages/ActivityPage';
import attendancePage from '../pages/AttendancePage';
import customerPage from '../pages/CustomerPage';
import projectPage from '../pages/ProjectPage';
import reportPage from '../pages/ReportPage';
import timesheetPage from '../pages/TimesheetPage';
import {
  buildNameMatcher,
  createCustomerProjectActivity,
  findTestRow,
} from '../support/testHelpers';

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
    employeeNumber,
    approvalComment,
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
        timesheetPage.visitEmployeeTimesheet(employeeNumber, weekStart);
        timesheetPage.approve(approvalComment);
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
      cy.loginAsAdmin();
      projectPage.deleteStaleAutomationProjects(buildNameMatcher(data.map((entry) => entry.projectName)));
      customerPage.deleteStaleAutomationCustomers(buildNameMatcher(data.map((entry) => entry.customerName)));
    });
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
      const empNumber = rows.find((entry) => entry.employeeNumber)?.employeeNumber;
      cy.loginAsAdmin();
      attendancePage.clearRecordsForEmployee(empNumber);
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

    createCustomerProjectActivity(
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

    createCustomerProjectActivity(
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
      createTimesheetHours({
        project,
        activity,
        hoursMap: { 0: row.hoursDay1 },
      }).then((weekStart) => {
        cy.loginAsAdmin();
        reportPage.visitEmployeeReport();
        reportPage.selectEmployee(row.employeeQuery, row.employeeDisplay);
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

    createCustomerProjectActivity(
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

    createCustomerProjectActivity(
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
      createTimesheetHours({
        project,
        activity,
        hoursMap: { 0: row.approvedHours },
        submit: true,
        approve: true,
        employeeNumber: row.employeeNumber,
        approvalComment: row.approvalComment,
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
    attendancePage.clearRecordsForEmployee(row.employeeNumber);

    cy.loginAsEss();
    attendancePage.punchIn({ date: row.date, time: row.inTime });
    cy.contains('h6', 'Punch Out').should('be.visible');
    attendancePage.fillPunchForm({ date: row.date, time: row.outTime });
    cy.get('.oxd-input--error').should('not.exist');
    attendancePage.submitPunchOut();
    cy.contains('Successfully Saved').should('be.visible');

    cy.loginAsAdmin();
    reportPage.visitAttendanceSummaryReport();
    reportPage.selectEmployee(row.employeeQuery, row.employeeDisplay);
    reportPage.setDateRange(row.date, row.date);
    reportPage.view();

    cy.get('.rgRow')
      .should('contain.text', row.employeeDisplay)
      .and('contain.text', row.expected);
    cy.contains(`Total Duration (Hours): ${row.expected}`).should('be.visible');

    attendancePage.clearRecordsForEmployee(row.employeeNumber);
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

    createCustomerProjectActivity(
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
      createTimesheetHours({
        project,
        activity,
        hoursMap: { 0: row.approvedHours },
        submit: true,
        approve: true,
        employeeNumber: row.employeeNumber,
        approvalComment: row.approvalComment,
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
          reportPage.selectEmployee(row.employeeQuery, row.employeeDisplay);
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
