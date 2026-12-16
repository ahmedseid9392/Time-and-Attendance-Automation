class TimesheetPage {
  visitMyTimesheet(startDate) {
    const query = startDate ? `?startDate=${startDate}` : '';
    cy.visit(`/web/index.php/time/viewMyTimesheet${query}`);
    this.waitForLoaded();
  }

  visitEmployeeTimesheets() {
    cy.visit('/web/index.php/time/viewEmployeeTimesheet');
    this.waitForLoaded();
  }

  searchEmployeeTimesheet(query, display) {
    this.visitEmployeeTimesheets();
    cy.contains('.oxd-input-group', 'Employee Name').find('input').clear().type(query);
    cy.contains('.oxd-autocomplete-option', display).click();
    cy.contains('button[type="submit"]', 'View').click();
    this.waitForLoaded();
  }

  visitEmployeeTimesheet(empNumber, startDate) {
    const query = startDate ? `?startDate=${startDate}` : '';
    cy.visit(`/web/index.php/time/viewTimesheet/employeeId/${empNumber}${query}`);
    this.waitForLoaded();
  }

  waitForLoaded() {
    cy.get('.oxd-loading-spinner').should('not.exist');
  }

  findUnusedWeekStartDate(startFrom = '2026-11-29') {
    const stepBack = (dateStr) => {
      const dt = new Date(`${dateStr}T00:00:00Z`);
      dt.setUTCDate(dt.getUTCDate() - 7);
      return dt.toISOString().slice(0, 10);
    };

    const probe = (dateStr, attempts = 0) => {
      if (attempts > 500) {
        throw new Error('Could not find an unused timesheet week');
      }
      return cy.request({
        method: 'GET',
        url: `/web/index.php/api/v2/time/timesheets/default?date=${dateStr}`,
      }).then((res) => {
        const ts = res.body?.data;
        if (!ts?.id) {
          return ts.startDate;
        }
        if (ts.status?.id === 'NOT SUBMITTED') {
          return cy.request({
            method: 'GET',
            url: `/web/index.php/api/v2/time/timesheets/${ts.id}/entries`,
          }).then((entriesRes) => {
            if (!(entriesRes.body?.data || []).length) {
              return ts.startDate;
            }
            return probe(stepBack(dateStr), attempts + 1);
          });
        }
        return probe(stepBack(dateStr), attempts + 1);
      });
    };

    return probe(startFrom);
  }

  openEditMyTimesheet(startDate) {
    this.visitMyTimesheet(startDate);
    cy.contains('h6', 'My Timesheet').should('be.visible');
    cy.contains('button', /Create Timesheet|Edit/).should('be.visible');
    cy.get('body').then(($body) => {
      if ($body.find('button:contains("Create Timesheet")').length) {
        cy.intercept('POST', '**/api/v2/time/timesheets').as('createTimesheet');
        cy.contains('button', 'Create Timesheet').click();
        cy.wait('@createTimesheet').its('response.statusCode').should('be.oneOf', [200, 201]);
        this.waitForLoaded();
      }
    });
    cy.contains('button', 'Edit').should('be.visible').click();
    cy.location('pathname').should('include', '/time/editTimesheet');
    this.waitForLoaded();
    this.row(0).find('input[placeholder="Type for hints..."]').should('be.visible');
  }

  row(index = 0) {
    return cy.get('.orangehrm-timesheet-table-body-row').eq(index);
  }

  addRow() {
    cy.contains('Add Row').closest('tr').find('button').click();
  }

  selectProject(project, rowIndex = 0) {
    cy.intercept('GET', '**/api/v2/time/projects*').as('searchTimesheetProject');
    const getInput = () => this.row(rowIndex).find('input[placeholder="Type for hints..."]');
    getInput().click().clear().type(project, { delay: 15 });
    getInput().should('have.value', project);
    cy.wait('@searchTimesheetProject', { timeout: 15000 });
    cy.contains('.oxd-autocomplete-option', project, { timeout: 15000 })
      .should('be.visible')
      .click();
  }

  selectActivity(activity, rowIndex = 0) {
    this.row(rowIndex).find('.oxd-select-text').click();
    cy.contains('.oxd-select-option', activity).click();
  }

  dayInput(dayIndex, rowIndex = 0) {
    return this.row(rowIndex).find('td input.oxd-input').eq(dayIndex);
  }

  enterHours(dayIndex, hours, rowIndex = 0) {
    this.dayInput(dayIndex, rowIndex).clear().type(hours);
  }

  setupRow({ project, activity, hoursMap = {}, rowIndex = 0 }) {
    this.selectProject(project, rowIndex);
    this.selectActivity(activity, rowIndex);
    Object.entries(hoursMap).forEach(([dayIndex, hours]) => {
      this.enterHours(Number(dayIndex), hours, rowIndex);
    });
  }

  save() {
    cy.contains('button', 'Save').click();
  }

  submit() {
    cy.contains('button', 'Submit').click();
    this.waitForLoaded();
  }

  statusText() {
    return cy.get('.orangehrm-timesheet-footer--title');
  }

  weeklyTotalCell() {
    return cy.get('.orangehrm-timesheet-table-body-row.--total td').last();
  }

  commentInput() {
    return cy.contains('.oxd-input-group', 'Comment').find('textarea');
  }

  approve(comment) {
    if (comment) this.commentInput().clear().type(comment);
    cy.contains('button', 'Approve').click();
    this.waitForLoaded();
  }

  reject(comment) {
    if (comment) this.commentInput().clear().type(comment);
    cy.contains('button', 'Reject').click();
    this.waitForLoaded();
  }

  reset() {
    cy.contains('button', 'Reset').click();
    this.waitForLoaded();
  }

  clearTimesheetEntriesByWeek(startDate, { resetIfApproved = false } = {}) {
    if (!startDate) return cy.wrap(null);

    return cy.request({
      method: 'GET',
      url: `/web/index.php/api/v2/time/timesheets/default?date=${startDate}`,
      failOnStatusCode: false,
    }).then((res) => {
      const ts = res.body?.data;
      if (!ts?.id) return cy.wrap(null);

      const maybeReset = () => {
        if (!resetIfApproved || ts.status?.id !== 'APPROVED') return cy.wrap(null);
        cy.loginAsAdmin();
        return cy.request({
          method: 'PUT',
          url: `/web/index.php/api/v2/time/timesheets/${ts.id}`,
          body: { action: 'RESET' },
          failOnStatusCode: false,
        }).then(() => cy.loginAsEss());
      };

      return maybeReset().then(() =>
        cy.request({
          method: 'GET',
          url: `/web/index.php/api/v2/time/timesheets/${ts.id}/entries`,
          failOnStatusCode: false,
        }).then((entriesRes) => {
          const entries = entriesRes.body?.data || [];
          if (!entries.length) return cy.wrap(null);

          const deletedEntries = entries.map((entry) => ({
            projectId: entry.project.id,
            activityId: entry.activity.id,
          }));

          return cy.request({
            method: 'PUT',
            url: `/web/index.php/api/v2/time/timesheets/${ts.id}/entries`,
            body: { entries: [], deletedEntries },
            failOnStatusCode: false,
          });
        }),
      );
    });
  }
}

export default new TimesheetPage();
