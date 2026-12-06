class LoginPage {
  visit() {
    cy.visit('/web/index.php/auth/login');
  }

  usernameInput() {
    return cy.get('input[name="username"]');
  }

  passwordInput() {
    return cy.get('input[name="password"]');
  }

  submit() {
    cy.get('button[type="submit"]').click();
  }

  login(username, password) {
    if (username) this.usernameInput().type(username);
    if (password) this.passwordInput().type(password, { log: false });
    this.submit();
  }

  logout() {
    cy.get('.oxd-userdropdown-tab').click();
    return cy.contains('a.oxd-userdropdown-link', 'Logout')
      .invoke('attr', 'href')
      .then((logoutUrl) => {
        expect(logoutUrl).to.be.a('string').and.not.be.empty;
        return logoutUrl;
      });
  }
}

export default new LoginPage();
