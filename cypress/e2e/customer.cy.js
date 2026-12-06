import customerPage from '../pages/CustomerPage';

describe('Time - Customers', () => {
  let rows;

  before(() => {
    cy.task('readExcel', {
      file: 'cypress/data/time-data.xlsx',
      sheet: 'Sheet1',
    }).then((data) => { rows = data; });
  });

  beforeEach(() => {
    cy.loginAsAdmin();
    customerPage.visitAdd();
  });

  it('TC_CUS_001: adds a valid customer', () => {
    const row = rows.find((r) => r.testId === 'TC_CUS_001');
    customerPage.addCustomer(`${row.name}_${Date.now()}`);
    cy.contains(row.expected).should('be.visible');
  });

  it('TC_CUS_002: requires a customer name', () => {
    const row = rows.find((r) => r.testId === 'TC_CUS_002');
    customerPage.addCustomer(row.name);
    cy.contains(row.expected).should('be.visible');
  });
});
