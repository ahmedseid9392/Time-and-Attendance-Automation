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
  cy.location('pathname').should('match', /\/time\/saveProject\/\d+$/);
};

describe('Time - Projects', () => {
  let projectNames;
  let customerNames;

  before(() => {
    cy.loginAsAdmin();
    projectPage.deleteStaleAutomationProjects();
    customerPage.deleteStaleAutomationCustomers();
  });

  beforeEach(() => {
    projectNames = [];
    customerNames = [];
    cy.loginAsAdmin();
  });

  afterEach(() => {
    if (!projectNames.length && !customerNames.length) return;

    cy.loginAsAdmin();
    [...new Set(projectNames)].reverse().forEach((name) => projectPage.deleteIfExists(name));
    [...new Set(customerNames)].reverse().forEach((name) => customerPage.deleteIfExists(name));
  });

  it('TC_PRJ_001: adds a project linked to a customer', () => {
    const customer = uniqueName('TC_PRJ_001_CUSTOMER');
    const project = uniqueName('TC_PRJ_001_PROJECT');
    customerNames.push(customer);
    projectNames.push(project);

    createCustomer(customer);
    createProject(project, customer);

    projectPage.visitList();
    projectPage.rowByName(project).should('contain.text', customer);
  });

  it('TC_PRJ_002: requires both a project name and customer', () => {
    projectPage.visitAdd();
    projectPage.submit();

    projectPage.nameInput()
      .closest('.oxd-input-group')
      .find('.oxd-input-field-error-message')
      .should('have.text', 'Required');
    projectPage.customerInput()
      .closest('.oxd-input-group')
      .find('.oxd-input-field-error-message')
      .should('have.text', 'Required');
  });

  it('TC_PRJ_003: rejects a duplicate project name', () => {
    const customer = uniqueName('TC_PRJ_003_CUSTOMER');
    const project = uniqueName('TC_PRJ_003_PROJECT');
    customerNames.push(customer);
    projectNames.push(project);

    createCustomer(customer);
    createProject(project, customer);

    projectPage.visitAdd();
    projectPage.selectCustomer(customer);
    projectPage.nameInput().type(project).blur();
    projectPage.nameInput()
      .closest('.oxd-input-group')
      .find('.oxd-input-field-error-message')
      .should('contain.text', 'Already exists');
  });

  it('TC_PRJ_004: filters projects by customer', () => {
    const customer = uniqueName('TC_PRJ_004_CUSTOMER');
    const otherCustomer = uniqueName('TC_PRJ_004_OTHER_CUSTOMER');
    const project = uniqueName('TC_PRJ_004_PROJECT');
    const otherProject = uniqueName('TC_PRJ_004_OTHER_PROJECT');
    customerNames.push(customer, otherCustomer);
    projectNames.push(project, otherProject);

    createCustomer(customer);
    createProject(project, customer);
    createCustomer(otherCustomer);
    createProject(otherProject, otherCustomer);

    projectPage.searchByCustomer(customer);
    projectPage.rowByName(project).should('contain.text', customer);
    cy.get('.oxd-table-body').should('not.contain.text', otherProject);
  });
});
