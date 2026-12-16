import activityPage from '../pages/ActivityPage';
import customerPage from '../pages/CustomerPage';
import projectPage from '../pages/ProjectPage';
import {
  addActivity,
  createCustomer,
  createProject,
  deleteStaleRecordsByPrefix,
  findTestRow,
} from '../support/testHelpers';

describe('Time - Project activities', () => {
  let rows;
  let projectNames;
  let customerNames;
  let activityNames;
  let projectIds;

  before(() => {
    cy.loginAsAdmin();
    cy.task('readExcel', {
      file: 'cypress/data/time-data.xlsx',
      sheet: 'Activities',
    }).then((data) => {
      rows = data;
      const knownProjects = new Set(
        data.flatMap((row) => [row.projectName, row.otherProjectName]).filter(Boolean),
      );
      const knownCustomers = new Set(
        data.map((row) => row.customerName).filter(Boolean),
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
    const customer = row.customerName;
    const project = row.projectName;
    const activity = row.activityName;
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
    const customer = row.customerName;
    const project = row.projectName;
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
    const customer = row.customerName;
    const project = row.projectName;
    const activity = row.activityName;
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

  it('TC_ACT_004: edits and deletes an activity and allows same name in another project', () => {
    const row = findTestRow(rows, 'TC_ACT_004');
    const customer = row.customerName;
    const project1 = row.projectName;
    const project2 = row.otherProjectName;
    const activity = row.activityName;
    const editedActivity = row.editedActivityName;
    customerNames.push(customer);
    projectNames.push(project1, project2);
    activityNames.push(activity, editedActivity);

    createCustomer(customer);
    createProject(project1, customer).then((id1) => {
      projectIds.push(id1);
      addActivity(id1, activity);

      activityPage.editActivity(activity, editedActivity);
      cy.contains(row.expected).should('be.visible');
      activityPage.rowByName(editedActivity).should('be.visible');

      createProject(project2, customer).then((id2) => {
        projectIds.push(id2);
        addActivity(id2, editedActivity);

        activityPage.visitProject(id1);
        activityPage.deleteActivity(editedActivity);
        activityPage.activitiesContainer().should('not.contain.text', editedActivity);
      });
    });
  });

  it('TC_ACT_005: bulk deletes activities using row checkboxes', () => {
    const row = findTestRow(rows, 'TC_ACT_005');
    const customer = row.customerName;
    const project = row.projectName;
    const act1 = `${row.activityName} 1`;
    const act2 = `${row.activityName} 2`;
    customerNames.push(customer);
    projectNames.push(project);
    activityNames.push(act1, act2);

    createCustomer(customer);
    createProject(project, customer).then((projectId) => {
      projectIds.push(projectId);
      addActivity(projectId, act1);
      addActivity(projectId, act2);

      activityPage.deleteActivitiesByCheckbox([act1, act2]);
      activityPage.activitiesContainer().should('not.contain.text', act1)
        .and('not.contain.text', act2);
    });
  });
});
