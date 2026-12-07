import activityPage from '../pages/ActivityPage';
import customerPage from '../pages/CustomerPage';
import projectPage from '../pages/ProjectPage';
import { addActivity, createCustomer, createProject, findTestRow, uniqueName } from '../support/testHelpers';

describe('Time - Project activities', () => {
  let rows;
  let projectNames;
  let customerNames;
  let activityNames;
  let projectIds;

  before(() => {
    cy.task('readExcel', {
      file: 'cypress/data/time-data.xlsx',
      sheet: 'Activities',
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
    cy.loginAsAdmin();
  });

  afterEach(() => {
    if (!projectNames.length && !customerNames.length) return;

    cy.loginAsAdmin();
    projectIds.forEach((id) => {
      [...new Set(activityNames)].reverse()
        .forEach((name) => activityPage.deleteIfExists(id, name));
    });
    [...new Set(projectNames)].reverse().forEach((name) => projectPage.deleteIfExists(name));
    [...new Set(customerNames)].reverse().forEach((name) => customerPage.deleteIfExists(name));
  });

  it('TC_ACT_001: adds an activity to a project', () => {
    const row = findTestRow(rows, 'TC_ACT_001');
    const customer = uniqueName(row.customerPrefix);
    const project = uniqueName(row.projectPrefix);
    const activity = uniqueName(row.activityPrefix);
    customerNames.push(customer);
    projectNames.push(project);
    activityNames.push(activity);

    createCustomer(customer);
    createProject(project, customer).then((id) => {
      projectIds.push(id);
      addActivity(id, activity);
    });
  });

  it('TC_ACT_002: requires an activity name', () => {
    const row = findTestRow(rows, 'TC_ACT_002');
    const customer = uniqueName(row.customerPrefix);
    const project = uniqueName(row.projectPrefix);
    customerNames.push(customer);
    projectNames.push(project);

    createCustomer(customer);
    createProject(project, customer).then((id) => {
      projectIds.push(id);
      activityPage.openAdd();
      activityPage.save();
      activityPage.nameInput()
        .closest('.oxd-input-group')
        .find('.oxd-input-field-error-message')
        .should('have.text', row.expected);
    });
  });

  it('TC_ACT_003: rejects a duplicate activity within a project', () => {
    const row = findTestRow(rows, 'TC_ACT_003');
    const customer = uniqueName(row.customerPrefix);
    const project = uniqueName(row.projectPrefix);
    const activity = uniqueName(row.activityPrefix);
    customerNames.push(customer);
    projectNames.push(project);
    activityNames.push(activity);

    createCustomer(customer);
    createProject(project, customer).then((id) => {
      projectIds.push(id);
      addActivity(id, activity);
      activityPage.openAdd();
      activityPage.nameInput().type(activity);
      activityPage.nameInput()
        .closest('.oxd-input-group')
        .find('.oxd-input-field-error-message')
        .should('contain.text', row.expected);
    });
  });
});
