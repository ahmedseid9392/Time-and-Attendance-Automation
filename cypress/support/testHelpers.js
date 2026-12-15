import activityPage from '../pages/ActivityPage';
import customerPage from '../pages/CustomerPage';
import projectPage from '../pages/ProjectPage';

export const uniqueName = (prefix) => {
  const cleanPrefix = String(prefix || 'TEST').replace(/^QA_/, '');
  return `QA_${cleanPrefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
};

export const findTestRow = (rows, testId) => {
  const row = rows.find((entry) => entry.testId === testId);
  expect(row, `Test data row for ${testId}`).to.exist;
  return row;
};

export const createCustomer = (name) => {
  cy.intercept('POST', '**/api/v2/time/customers').as('createCustomer');
  customerPage.visitAdd();
  customerPage.addCustomer(name);
  cy.wait('@createCustomer').its('response.statusCode').should('be.oneOf', [200, 201]);
  cy.contains('Successfully Saved').should('be.visible');
};

export const createProject = (name, customer, { description, adminQuery, adminDisplay } = {}) => {
  cy.intercept('POST', '**/api/v2/time/projects').as('createProject');
  projectPage.visitAdd();
  projectPage.nameInput().type(name);
  projectPage.selectCustomer(customer);
  if (description) projectPage.setDescription(description);
  if (adminQuery && adminDisplay) projectPage.selectProjectAdmin(adminQuery, adminDisplay);
  projectPage.submit();
  cy.wait('@createProject').its('response.statusCode').should('be.oneOf', [200, 201]);
  return cy.location('pathname')
    .should('match', /\/time\/saveProject\/\d+$/)
    .then((pathname) => Number(pathname.match(/\/(\d+)$/)[1]));
};

export const addActivity = (projectId, name) => {
  cy.intercept('POST', `**/api/v2/time/project/${projectId}/activities`).as('createActivity');
  activityPage.openAdd();
  activityPage.nameInput().type(name);
  activityPage.save();
  cy.wait('@createActivity').its('response.statusCode').should('be.oneOf', [200, 201]);
  return activityPage.rowByName(name).should('be.visible');
};

const matchesRecordName = (matcher, name) => {
  if (matcher instanceof RegExp) return matcher.test(name);
  if (typeof matcher === 'function') return matcher(name);
  if (matcher instanceof Set) return matcher.has(name);
  if (Array.isArray(matcher)) return matcher.includes(name);
  return false;
};

export const deleteStaleRecordsByPrefix = (listUrl, deleteUrl, prefix = /^QA_/) => cy.request({
  method: 'GET',
  url: listUrl,
  failOnStatusCode: false,
}).then((response) => {
  const ids = (response.body?.data || [])
    .filter((item) => matchesRecordName(prefix, item.name))
    .map((item) => item.id);
  if (!ids.length) return cy.wrap(null);

  return cy.request({
    method: 'DELETE',
    url: deleteUrl,
    body: { ids },
    failOnStatusCode: false,
  }).then((deleteRes) => {
    if (deleteRes.status < 400 || ids.length === 1) return cy.wrap(null);

    return cy.wrap(ids).each((id) => cy.request({
      method: 'DELETE',
      url: deleteUrl,
      body: { ids: [id] },
      failOnStatusCode: false,
    }));
  });
});

export const bulkDeleteByCheckboxes = (containerGetter, rowTexts) => {
  rowTexts.forEach((text) => {
    containerGetter()
      .contains('.oxd-table-body .oxd-table-row', text)
      .find('input[type="checkbox"]')
      .click({ force: true });
  });
  containerGetter().contains('button', 'Delete Selected').click();
  cy.contains('button', 'Yes, Delete').click();
  cy.contains('Successfully Deleted').should('be.visible');
};

export const createCustomerProjectActivity = (prefix, trackers = {}) => {
  const customer = uniqueName(`${prefix}_CUS`);
  const project = uniqueName(`${prefix}_PRJ`);
  const activity = uniqueName(`${prefix}_ACT`);
  trackers.customerNames?.push(customer);
  trackers.projectNames?.push(project);
  trackers.activityNames?.push(activity);

  cy.loginAsAdmin();
  createCustomer(customer);
  return createProject(project, customer).then((projectId) => {
    trackers.projectIds?.push(projectId);
    return addActivity(projectId, activity).then(() => ({
      customer,
      project,
      activity,
      projectId,
    }));
  });
};
