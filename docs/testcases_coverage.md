# Project 7 Test Coverage Summary

**Summary:** The **58 test cases** in [Project7_Test_Cases_RTM.xlsx](Project7_Test_Cases_RTM.xlsx) match **1-to-1** with all **58 automated Cypress tests** across the 8 spec files under `cypress/e2e/` and cover **100% of `REQ-01` through `REQ-10`**, exceeding Project 7's minimums (`>= 40` test cases designed, `>= 30` automated, `>= 2` roles, complete approval workflow, external Excel datasets, and Mochawesome reporting).

---

## Coverage by Requirement & Spec

| Req ID   | Module             | Cases                    | Spec File                      | Highlights Covered                                                                                                                                                        |
| -------- | ------------------ | ------------------------ | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `REQ-01` | Authentication     | 4 (`TC_LOGIN_001`–`004`) | `cypress/e2e/auth-roles.cy.js` | Valid Admin login, invalid username/password rejection, empty required validation, logout + Time URL session invalidation                                                 |
| `REQ-02` | Role Access        | 4 (`TC_ROLE_001`–`004`)  | `cypress/e2e/auth-roles.cy.js` | Hidden Admin menu for ESS + HTTP `403` enforcement across all 10 restricted Admin Time, Attendance, Project Info, and Report URLs                                         |
| `REQ-03` | Customers          | 7 (`TC_CUS_001`–`007`)   | `cypress/e2e/customer.cy.js`   | Add, required validation, duplicate check, `51`-char limit boundary, edit + persistence, delete, checkbox bulk delete (real Excel names)                                  |
| `REQ-04` | Projects           | 8 (`TC_PRJ_001`–`008`)   | `cypress/e2e/project.cy.js`    | Add linked to customer, required fields, duplicate check, search by customer/project/admin, edit + delete, description & Project Admin (`Yirga Zd`), checkbox bulk delete |
| `REQ-05` | Activities         | 5 (`TC_ACT_001`–`005`)   | `cypress/e2e/activity.cy.js`   | Add to project, required validation, duplicate check within project, edit/delete & reuse same name in second project, checkbox bulk delete                                |
| `REQ-06` | Attendance         | 6 (`TC_ATT_001`–`006`)   | `cypress/e2e/attendance.cy.js` | Punch In, Punch Out, out < in rejection, duration calculation (`9.00` hrs), overlap rejection, Admin Configuration time-editing lock/unlock toggle                        |
| `REQ-07` | Attendance Records | 5 (`TC_REC_001`–`005`)   | `cypress/e2e/attendance.cy.js` | ESS My Records date search, Admin employee+date search, empty-date `No Records Found`, all-employee view & UI trash delete, Admin edit record & checkbox bulk delete      |
| `REQ-08` | My Timesheets      | 6 (`TC_TS_001`–`006`)    | `cypress/e2e/timesheet.cy.js`  | Save project/activity hours + reload persistence, `24:00` multi-row day boundary, `>24:00` rejection, non-numeric rejection, weekly sum (`14:15`), submit (`Submitted`)   |
| `REQ-09` | Timesheet Approval | 6 (`TC_APR_001`–`006`)   | `cypress/e2e/approval.cy.js`   | Approve, reject with comment, ESS edit & resubmit, ESS lock on approved timesheet, Action History audit row, Employee Timesheets UI search & Admin Reset                  |
| `REQ-10` | Reports            | 7 (`TC_RPT_001`–`007`)   | `cypress/e2e/reports.cy.js`    | Project Report, Employee Report, date-range exclusion, Project & Employee mandatory filter errors, `Only Include Approved Timesheets` filter, Attendance Summary Report   |

**Total:** **58 designed / 58 automated (`100%` of `REQ-01`–`REQ-10`)**, with external test data in [time-data.xlsx](../cypress/data/time-data.xlsx) (50 feature rows across 6 sheets) and credentials in `cypress.env.json` (`8` auth/role tests).

---

## Remaining Optional Edge Notes (Out of Baseline Scope)

- **Delete protection on in-use records:** `TC_CUS_006` and `TC_PRJ_005` verify deleting unused records; an explicit negative UI test verifying OrangeHRM blocks deleting customers/projects that already have logged timesheet hours is not separately automated.
- **Secondary report sub-filters:** Employee Report optional `Project Name` / `Activity Name` filters and Attendance Summary Report optional `Job Title` / `Sub Unit` / `Employment Status` filters are not separately tested.
- **Full non-parallel regression run:** Close any open `cypress open` window before running `npm run cy:run:chrome` (or `npm run cy:record:chrome`) so all 58 tests complete cleanly together without `deleteStaleAutomationProjects()` collisions and write a complete [index.html](../cypress/reports/html/index.html) Mochawesome report.
