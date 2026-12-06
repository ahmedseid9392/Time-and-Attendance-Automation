# OrangeHRM Time Automation

Cypress end-to-end automation for OrangeHRM time-management workflows.

## Running tests

Install dependencies with `npm install`, then run Cypress with:

```sh
npx cypress open
npx cypress run
```

Set environment-specific credentials locally; do not commit passwords. Generated reports, screenshots, and videos are ignored by Git.

## Project layout

- `cypress/e2e/` contains module test specs.
- `cypress/pages/` contains page objects.
- `cypress/support/` contains reusable commands and Cypress setup.
- `cypress/data/` contains spreadsheet test data.
- `docs/` is reserved for project test and reporting documents.
