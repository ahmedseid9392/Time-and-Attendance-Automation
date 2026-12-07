import activityPage from '../pages/ActivityPage';
import customerPage from '../pages/CustomerPage';
import projectPage from '../pages/ProjectPage';

const uniqueName = (testId) =>
  `QA_${testId}_${Date.now()}_${Math.random().toString(36).slice(2, 7).toUpperCase()}`;

const createCustomer = (name) => {
  customerPage.visitAdd();
  customerPage.addCustomer(name);
  cy.contains('Successfully Saved').should('be.visible');
};

const createProject = (name, customer) => {
  cy.intercept('POST', '**/api/v2/time/projects').as('createProject');
  projectPage.visitAdd();
  projectPage.nameInput().type(name);
  projectPage.selectCustomer(customer);
  projectPage.submit();
  cy.wait('@createProject').its('response.statusCode').should('be.oneOf', [200, 201]);
  return cy.location('pathname')
    .should('match', /\/time\/saveProject\/\d+$/)
    .then((pathname) => Number(pathname.match(/\/(\d+)$/)[1]));
};

const addActivity = (projectId, name) => {
  cy.intercept('POST', `**/api/v2/time/project/${projectId}/activities`).as('createActivity');
  activityPage.openAdd();
  activityPage.nameInput().type(name);
  activityPage.save();
  cy.wait('@createActivity').its('response.statusCode').should('be.oneOf', [200, 201]);
  activityPage.rowByName(name).should('be.visible');
};

describe('Time - Project activities', () => {
  let projectNames;
  let customerNames;
  let activityNames;
  let projectId;

  before(() => {
    cy.loginAsAdmin();
    projectPage.deleteStaleAutomationProjects();
    customerPage.deleteStaleAutomationCustomers();
  });

  beforeEach(() => {
    projectNames = [];
    customerNames = [];
    activityNames = [];
    projectId = null;
    cy.loginAsAdmin();
  });

  afterEach(() => {
    if (!projectNames.length && !customerNames.length) return;

    cy.loginAsAdmin();
    if (projectId) {
      [...new Set(activityNames)].reverse()
        .forEach((name) => activityPage.deleteIfExists(projectId, name));
    }
    [...new Set(projectNames)].reverse().forEach((name) => projectPage.deleteIfExists(name));
    [...new Set(customerNames)].reverse().forEach((name) => customerPage.deleteIfExists(name));
  });

  it('TC_ACT_001: adds an activity to a project', () => {
    const customer = uniqueName('TC_ACT_001_CUSTOMER');
    const project = uniqueName('TC_ACT_001_PROJECT');
    const activity = uniqueName('TC_ACT_001_ACTIVITY');
    customerNames.push(customer);
    projectNames.push(project);
    activityNames.push(activity);

    createCustomer(customer);
    createProject(project, customer).then((id) => {
      projectId = id;
      addActivity(projectId, activity);
    });
  });

  it('TC_ACT_002: requires an activity name', () => {
    const customer = uniqueName('TC_ACT_002_CUSTOMER');
    const project = uniqueName('TC_ACT_002_PROJECT');
    customerNames.push(customer);
    projectNames.push(project);

    createCustomer(customer);
    createProject(project, customer).then((id) => {
      projectId = id;
      activityPage.openAdd();
      activityPage.save();
      activityPage.nameInput()
        .closest('.oxd-input-group')
        .find('.oxd-input-field-error-message')
        .should('have.text', 'Required');
    });
  });

  it('TC_ACT_003: rejects a duplicate activity within a project', () => {
    const customer = uniqueName('TC_ACT_003_CUSTOMER');
    const project = uniqueName('TC_ACT_003_PROJECT');
    const activity = uniqueName('TC_ACT_003_ACTIVITY');
    customerNames.push(customer);
    projectNames.push(project);
    activityNames.push(activity);

    createCustomer(customer);
    createProject(project, customer).then((id) => {
      projectId = id;
      addActivity(projectId, activity);
      activityPage.openAdd();
      activityPage.nameInput().type(activity);
      activityPage.nameInput()
        .closest('.oxd-input-group')
        .find('.oxd-input-field-error-message')
        .should('contain.text', 'Already exists');
    });
  });
});
