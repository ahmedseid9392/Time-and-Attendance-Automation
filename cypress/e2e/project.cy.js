import customerPage from '../pages/CustomerPage';
import projectPage from '../pages/ProjectPage';
import {
  createCustomer,
  createProject,
  deleteStaleRecordsByPrefix,
  findTestRow,
} from '../support/testHelpers';

describe('Time - Projects', () => {
  let rows;
  let projectNames;
  let customerNames;

  before(() => {
    cy.loginAsAdmin();
    cy.task('readExcel', {
      file: 'cypress/data/time-data.xlsx',
      sheet: 'Projects',
    }).then((data) => {
      rows = data;
      const knownProjects = new Set(
        data.flatMap((row) => [
          row.projectName,
          row.otherProjectName,
          row.editedProjectName,
          row.projectName ? `${row.projectName} 1` : '',
          row.projectName ? `${row.projectName} 2` : '',
        ]).filter(Boolean),
      );
      const knownCustomers = new Set(
        data.flatMap((row) => [row.customerName, row.otherCustomerName]).filter(Boolean),
      );

      deleteStaleRecordsByPrefix(
        '/web/index.php/api/v2/time/projects?limit=200&offset=0',
        '/web/index.php/api/v2/time/projects',
        (name) => /^QA_/.test(name) || knownProjects.has(name),
      );
      deleteStaleRecordsByPrefix(
        '/web/index.php/api/v2/time/customers?limit=200&offset=0',
        '/web/index.php/api/v2/time/customers',
        (name) => /^QA_/.test(name) || knownCustomers.has(name),
      );
    });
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
    const customer = row.customerName;
    const project = row.projectName;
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
    const customer = row.customerName;
    const project = row.projectName;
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
    const customer = row.customerName;
    const otherCustomer = row.otherCustomerName;
    const project = row.projectName;
    const otherProject = row.otherProjectName;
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

  it('TC_PRJ_005: edits and deletes an unused project', () => {
    const row = findTestRow(rows, 'TC_PRJ_005');
    const customer = row.customerName;
    const project = row.projectName;
    const editedProject = row.editedProjectName;
    customerNames.push(customer);
    projectNames.push(project, editedProject);

    createCustomer(customer);
    createProject(project, customer);

    cy.intercept('PUT', '**/api/v2/time/projects/*').as('updateProject');
    projectPage.editProject(project, editedProject);
    cy.wait('@updateProject').its('response.statusCode').should('eq', 200);
    cy.contains(row.expected).should('be.visible');

    projectPage.visitList();
    projectPage.rowByName(editedProject).should('contain.text', customer);

    projectPage.deleteProject(editedProject);
    projectPage.assertNotListed(editedProject);
  });

  it('TC_PRJ_006: saves project description and project admin', () => {
    const row = findTestRow(rows, 'TC_PRJ_006');
    const customer = row.customerName;
    const project = row.projectName;
    customerNames.push(customer);
    projectNames.push(project);

    createCustomer(customer);
    createProject(project, customer, {
      description: row.description,
      adminQuery: row.adminQuery,
      adminDisplay: row.adminDisplay,
    }).then((projectId) => {
      projectPage.visitList();
      projectPage.rowByName(project).should('contain.text', row.adminDisplay);

      cy.visit(`/web/index.php/time/saveProject/${projectId}`);
      cy.get('.oxd-loading-spinner').should('not.exist');
      projectPage.descriptionInput().should('have.value', row.description);
      projectPage.projectAdminInput().invoke('val').should('match', /Yirga\s+Zd/);
    });
  });

  it('TC_PRJ_007: searches projects by project name and project admin', () => {
    const row = findTestRow(rows, 'TC_PRJ_007');
    const customer = row.customerName;
    const project1 = row.projectName;
    const project2 = row.otherProjectName;
    customerNames.push(customer);
    projectNames.push(project1, project2);

    createCustomer(customer);
    createProject(project1, customer, {
      adminQuery: row.adminQuery,
      adminDisplay: row.adminDisplay,
    });
    createProject(project2, customer);

    projectPage.searchByProject(project1);
    projectPage.rowByName(project1).should('be.visible');
    cy.get('.oxd-table-body').should('not.contain.text', project2);

    projectPage.searchByProjectAdmin(row.adminQuery, row.adminDisplay);
    projectPage.rowByName(project1).should('be.visible');
    cy.get('.oxd-table-body').should('not.contain.text', project2);
  });

  it('TC_PRJ_008: bulk deletes projects using row checkboxes', () => {
    const row = findTestRow(rows, 'TC_PRJ_008');
    const customer = row.customerName;
    const project1 = `${row.projectName} 1`;
    const project2 = `${row.projectName} 2`;
    customerNames.push(customer);
    projectNames.push(project1, project2);

    createCustomer(customer);
    createProject(project1, customer);
    createProject(project2, customer);

    projectPage.deleteProjectsByCheckbox([project1, project2]);
    projectPage.assertNotListed(project1);
    projectPage.assertNotListed(project2);
  });
});
