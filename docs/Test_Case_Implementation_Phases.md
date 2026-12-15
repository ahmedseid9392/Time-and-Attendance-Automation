# Test Case Implementation Phases

Implement and verify one phase at a time. Do not start a later phase until the
current phase meets its completion criteria.

## Working rules

1. Start with Phase 1 and work through its test cases in order.
2. Keep the case IDs from the test-case workbook in test names and script
   references.
3. Check off a case only after its automated test has been implemented and run.
4. If a case fails, fix or document the blocker before moving to the next case.
5. Update the RTM workbook's automation status and script reference as each
   case is completed.

## Completion criteria for each phase

- All cases in the phase have automated tests, or an explicit blocker is recorded.
- The phase's Cypress specs run successfully.
- Test data and any records created by the tests are handled safely.
- The RTM is updated with the final automation status and script references.

## Phase 1 — Authentication and role access

**Cases: 8** · **Spec:** `cypress/e2e/auth-roles.cy.js`

- [x] `TC_LOGIN_001` — Admin logs in with valid credentials
- [x] `TC_LOGIN_002` — Login rejects wrong password
- [x] `TC_LOGIN_003` — Login requires username and password
- [x] `TC_LOGIN_004` — Logout ends the session
- [x] `TC_ROLE_001` — ESS user cannot see Admin menu
- [x] `TC_ROLE_002` — ESS user cannot open Add Customer
- [x] `TC_ROLE_003` — ESS user cannot open Employee Timesheets
- [x] `TC_ROLE_004` — ESS user cannot open admin Project Info, Attendance, or Report pages

**Phase gate:** Verify login/logout behavior and confirm restricted users cannot
access administrator-only pages, including by direct URL across all 10 admin Time/Attendance/Report routes.

## Phase 2 — Customers

**Cases: 7** · **Spec:** `cypress/e2e/customer.cy.js`

- [x] `TC_CUS_001` — Add a valid customer
- [x] `TC_CUS_002` — Customer name is mandatory
- [x] `TC_CUS_003` — Duplicate customer name is rejected
- [x] `TC_CUS_004` — Name longer than limit is rejected
- [x] `TC_CUS_005` — Edit customer name
- [x] `TC_CUS_006` — Delete unused customer
- [x] `TC_CUS_007` — Bulk delete customers using row checkboxes

**Phase gate:** Passed. Tests use unique data, remove records they create, and
clear leftover test customers cleanly.

## Phase 3 — Projects and activities

**Cases: 13** · **Specs:** `cypress/e2e/project.cy.js`,
`cypress/e2e/activity.cy.js`

- [x] `TC_PRJ_001` — Add project with valid customer
- [x] `TC_PRJ_002` — Name and customer are mandatory
- [x] `TC_PRJ_003` — Duplicate project name is rejected
- [x] `TC_PRJ_004` — Search project by customer
- [x] `TC_PRJ_005` — Edit and delete unused project
- [x] `TC_PRJ_006` — Save project description and project admin
- [x] `TC_PRJ_007` — Search projects by project name and project admin
- [x] `TC_PRJ_008` — Bulk delete projects using row checkboxes
- [x] `TC_ACT_001` — Add activity to project
- [x] `TC_ACT_002` — Activity name is mandatory
- [x] `TC_ACT_003` — Duplicate activity in project is rejected
- [x] `TC_ACT_004` — Edit/delete activity and allow same name in another project
- [x] `TC_ACT_005` — Bulk delete activities using row checkboxes

**Phase gate:** Passed. Tests create the customer before the project and the
project before its activities, then clean up activities, projects, and customers
in dependency order.

## Phase 4 — Attendance and attendance records

**Cases: 11** · **Spec:** `cypress/e2e/attendance.cy.js`

- [x] `TC_ATT_001` — Employee punches in
- [x] `TC_ATT_002` — Employee punches out
- [x] `TC_ATT_003` — Punch out earlier than punch in is rejected
- [x] `TC_ATT_004` — Duration is calculated correctly
- [x] `TC_ATT_005` — Overlapping attendance is rejected
- [x] `TC_ATT_006` — Admin configures time-editing setting and controls ESS punch inputs
- [x] `TC_REC_001` — Search own records by date
- [x] `TC_REC_002` — Admin searches by employee and date
- [x] `TC_REC_003` — Date with no records
- [x] `TC_REC_004` — Admin views all employee records by date and deletes record via UI
- [x] `TC_REC_005` — Admin edits employee attendance record and deletes via checkbox

**Phase gate:** Passed. Covers `/attendance/configure`, `/attendance/punchIn`, `/attendance/punchOut`,
`/attendance/viewMyAttendanceRecord`, and `/attendance/viewAttendanceRecord`.

## Phase 5 — Timesheets and approvals

**Cases: 12** · **Specs:** `cypress/e2e/timesheet.cy.js`,
`cypress/e2e/approval.cy.js`

- [x] `TC_TS_001` — Save hours for project activity
- [x] `TC_TS_002` — Accept 24 hours in a day
- [x] `TC_TS_003` — Reject more than 24 hours
- [x] `TC_TS_004` — Reject non-numeric hours
- [x] `TC_TS_005` — Weekly total equals sum of days
- [x] `TC_TS_006` — Employee submits timesheet
- [x] `TC_APR_001` — Admin approves submitted timesheet
- [x] `TC_APR_002` — Admin rejects submitted timesheet
- [x] `TC_APR_003` — Employee corrects and resubmits
- [x] `TC_APR_004` — Employee cannot edit approved timesheet
- [x] `TC_APR_005` — Approval is recorded in history
- [x] `TC_APR_006` — Admin searches Employee Timesheets UI and resets approved timesheet

**Phase gate:** Passed. Covers `/time/viewMyTimesheet`, `/time/editTimesheet/{id}`,
`/time/viewEmployeeTimesheet`, and `/time/viewTimesheet/employeeId/{id}`.

## Phase 6 — Reports

**Cases: 7** · **Spec:** `cypress/e2e/reports.cy.js`

- [x] `TC_RPT_001` — Report by project
- [x] `TC_RPT_002` — Report by employee
- [x] `TC_RPT_003` — Report excludes dates outside range
- [x] `TC_RPT_004` — Report requires mandatory filter
- [x] `TC_RPT_005` — Approved-only report matches approved hours
- [x] `TC_RPT_006` — Attendance summary report by employee and date range
- [x] `TC_RPT_007` — Employee report requires mandatory employee and supports approved-only filter

**Phase gate:** Passed. Covers all three report pages: Project Reports, Employee Reports,
and Attendance Summary Report.

## Current baseline

The source is [`Project7_Test_Cases_RTM.xlsx`](Project7_Test_Cases_RTM.xlsx).
It lists 58 cases covering every page, form field, search filter, edit flow,
and bulk checkbox delete in the OrangeHRM Time & Attendance module, driven by
[`cypress/data/time-data.xlsx`](../cypress/data/time-data.xlsx) (using real
customer, project, and activity names in Phases 2–3 and isolated `QA_`
records in Phases 5–6) and `cypress.env.json`. All 6 `reports.cy.js` cases that
were temporarily skipped have been re-enabled (`it(...)`); run a single clean
non-parallel pass (`npm run cy:run:chrome` / `npm run cy:record:chrome` with no
concurrent `cypress open` window) to generate the final 58/58 Mochawesome and
Cypress Cloud reports.
