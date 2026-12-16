# OrangeHRM Time & Attendance Automation

End-to-end Cypress test automation framework (Page Object Model + data-driven Excel testing via SheetJS) for the **Time & Attendance** module of OrangeHRM Open Source (`5.9.1`), covering **58 automated test cases** across 10 requirements (`REQ-01`–`REQ-10`).

---

## Prerequisites

- **Node.js** `20.12+` (tested on `v24.22.1`, required for built-in `--env-file-if-exists` and `process.loadEnvFile`)
- **Docker** (to run OrangeHRM + MariaDB `10.11` locally via `docker-compose.yml`)
- **Google Chrome** (recommended for `cy:run:chrome` / `cy:record:chrome`)

---

## Setup Steps

1. **Install dependencies:**
   ```powershell
   npm install
   ```

2. **Start OrangeHRM locally with Docker:**
   ```powershell
   docker compose up -d
   ```
   Wait until `http://localhost:8080/web/index.php/auth/login` loads cleanly. Ensure your Admin and ESS test accounts exist in OrangeHRM (and `Change Current Time` / time-editing settings match).

3. **Create `.env` from `.env.example`** *(never commit `.env`)*:
   ```env
   CYPRESS_BASE_URL=http://localhost:8080
   CYPRESS_PROJECT_ID=your-cypress-project-id
   CYPRESS_RECORD_KEY=your-cypress-record-key
   ```

4. **Create `cypress.env.json` from `cypress.env.example.json`** *(never commit `cypress.env.json`)*:
   ```json
   {
     "adminUser": "your-admin-username",
     "adminPass": "your-admin-password",
     "essUser": "your-ess-username",
     "essPass": "your-ess-password",
     "wrongUser": "wronguser123",
     "wrongPass": "WrongPass@123",
     "emptyUser": "",
     "emptyPass": ""
   }
   ```

---

## Running Tests

> **Windows IDE Terminal Note:** If `ELECTRON_RUN_AS_NODE` is set in your shell, clear it first:
> ```powershell
> Remove-Item Env:ELECTRON_RUN_AS_NODE -ErrorAction SilentlyContinue
> ```
> Run tests sequentially against the shared local database (avoid running specs in `cypress open` at the same time as CLI runs).

- **Open Cypress Test Runner UI:**
  ```powershell
  npm run cy:open
  ```
- **Run full 58-test suite in headless Chrome (recommended):**
  ```powershell
  npm run cy:run:chrome
  ```
- **Run full suite in headless Electron:**
  ```powershell
  npm run cy:run
  ```
- **Run a single spec file:**
  ```powershell
  npm run cy:run:chrome -- --spec "cypress/e2e/auth-roles.cy.js"
  ```
- **Run and record results to Cypress Cloud:**
  ```powershell
  npm run cy:record:chrome
  ```
  *(Or `npm run cy:record` for Electron.)*

---

## Reports & Test Suites

- **Mochawesome HTML Report:** Generated after CLI runs at `cypress/reports/html/index.html` (gitignored).
- **8 Specs (58 Automated Cases):**
  - `auth-roles.cy.js` (`8`): Admin login/logout, validation, ESS menu & `403` URL access checks
  - `customer.cy.js` (`7`): Customers CRUD, validation, length limit, bulk delete
  - `project.cy.js` (`8`): Projects CRUD, search filters, description/admin persistence, bulk delete
  - `activity.cy.js` (`5`): Activities CRUD, cross-project reuse, duplicate & bulk delete
  - `attendance.cy.js` (`11`): Punch In/Out, durations, overlap rules, Configuration toggle, My/Employee Records
  - `timesheet.cy.js` (`6`): My Timesheets hour entry, `24:00` boundary, weekly totals, submit
  - `approval.cy.js` (`6`): Approve, reject, edit & resubmit, edit lock, action history, search & reset
  - `reports.cy.js` (`7`): Project, Employee, and Attendance Summary reports & Approved-Only filters

---

## Project Layout

```text
├── cypress/
│   ├── data/time-data.xlsx        # External Excel test datasets (6 sheets)
│   ├── e2e/                       # 8 Cypress test specs (58 cases)
│   ├── pages/                     # 7 Page Object Model classes
│   ├── reports/                   # Generated Mochawesome HTML/JSON reports (ignored)
│   └── support/
│       ├── commands.js            # Session-cached role login commands
│       ├── e2e.js                 # Global command & Mochawesome setup
│       └── testHelpers.js         # Excel lookup, name matching, setup & cleanup helpers
├── docs/
│   ├── OrangeHRM_Test_Plan.pdf
│   ├── Project7_Test_Cases_RTM.xlsx
│   ├── Test_Case_Implementation_Phases.md
│   └── Final_Test_Report.md
├── cypress.config.js              # Env loading, baseUrl, projectId & SheetJS readExcel task
├── cypress.env.example.json       # Credentials template
├── .env.example                   # Environment & Cypress Cloud config template
├── docker-compose.yml             # Local OrangeHRM + MariaDB stack
└── package.json                   # npm scripts & dependencies
```

---

## Links

- **GitHub Repository:** https://github.com/ahmedseid9392/Time-and-Attendance-Automation
- **Cypress Cloud Recorded Run:** https://cloud.cypress.io/projects/uw8ce8/runs/1

