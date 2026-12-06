class CustomerPage {
  visitAdd() {
    cy.visit('/web/index.php/time/addCustomer');
  }

  nameInput() {
    return cy.contains('.oxd-input-group', 'Name').find('input');
  }

  addCustomer(name) {
    if (name) this.nameInput().type(name);
    cy.get('button[type="submit"]').click();
  }
}
export default new CustomerPage();
