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
  customerPage.visitAdd();
  customerPage.addCustomer(name);
  cy.contains('Successfully Saved').should('be.visible');
};

export const createProject = (name, customer) => {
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

export const addActivity = (projectId, name) => {
  cy.intercept('POST', `**/api/v2/time/project/${projectId}/activities`).as('createActivity');
  activityPage.openAdd();
  activityPage.nameInput().type(name);
  activityPage.save();
  cy.wait('@createActivity').its('response.statusCode').should('be.oneOf', [200, 201]);
  activityPage.rowByName(name).should('be.visible');
};
