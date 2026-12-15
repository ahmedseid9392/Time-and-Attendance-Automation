import customerPage from '../pages/CustomerPage';
import projectPage from '../pages/ProjectPage';
import { createCustomer, createProject, findTestRow, uniqueName } from '../support/testHelpers';

describe('Time - Projects', () => {
  let rows;
  let projectNames;
  let customerNames;

  before(() => {
    cy.task('readExcel', {
      file: 'cypress/data/time-data.xlsx',
      sheet: 'Projects',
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
    cy.loginAsAdmin();
  });

  afterEach(() => {
    if (!projectNames.length && !customerNames.length) return;

    cy.loginAsAdmin();
    [...new Set(projectNames)].reverse().forEach((name) => projectPage.deleteIfExists(name));
    [...new Set(customerNames)].reverse().forEach((name) => customerPage.deleteIfExists(name));
  });

  it('TC_PRJ_001: adds a project linked to a customer', () => {
    const row = findTestRow(rows, 'TC_PRJ_001');
    const customer = uniqueName(row.customerPrefix);
    const project = uniqueName(row.projectPrefix);
    customerNames.push(customer);
    projectNames.push(project);

    createCustomer(customer);
    createProject(project, customer);

    projectPage.visitList();
    projectPage.rowByName(project).should('contain.text', customer);
  });

  it('TC_PRJ_002: requires both a project name and customer', () => {
    const row = findTestRow(rows, 'TC_PRJ_002');
    projectPage.visitAdd();
    projectPage.submit();

    projectPage.nameInput()
      .closest('.oxd-input-group')
      .find('.oxd-input-field-error-message')
      .should('have.text', row.expected);
    projectPage.customerInput()
      .closest('.oxd-input-group')
      .find('.oxd-input-field-error-message')
      .should('have.text', row.expected);
  });

  it('TC_PRJ_003: rejects a duplicate project name', () => {
    const row = findTestRow(rows, 'TC_PRJ_003');
    const customer = uniqueName(row.customerPrefix);
    const project = uniqueName(row.projectPrefix);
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
      .should('contain.text', row.expected);
  });

  it('TC_PRJ_004: filters projects by customer', () => {
    const row = findTestRow(rows, 'TC_PRJ_004');
    const customer = uniqueName(row.customerPrefix);
    const otherCustomer = uniqueName(row.otherCustomerPrefix);
    const project = uniqueName(row.projectPrefix);
    const otherProject = uniqueName(row.otherProjectPrefix);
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
