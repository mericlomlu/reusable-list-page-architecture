# Issues Feature Map

User journeys for `/{locale}/examples/issues` (TEST-06). Each row has one Playwright test in `e2e/issues.spec.ts` whose title starts with its ID; `guardrails/feature-maps.ts` compares both directions. Expected records come from `contract/parity/issues.json`, captured before the mock was removed, and are served by the real Spring Boot backend and PostgreSQL.

"Restores" means that a reload of the same URL shows the same records and the same control state. In the captured records, both sorts give the same order, so ISS-06 proves the control and the URL; the unit tests prove which `sort` is sent, and the backend's own tests prove that the two orders differ.

| ID | User action | Observable proof |
|---|---|---|
| ISS-01 | Open each status tab, then All | The status's records are shown and its tab is current; the URL holds `status` and restores it; All removes it |
| ISS-02 | Pick a priority, then another one, then All | Only the last priority's records are shown; the URL holds one `priority` and restores it; All removes it |
| ISS-03 | Pick a label, then another one | Only the last label's records are shown; the URL holds one `label` and restores it |
| ISS-04 | Pick a person as assignee, then Unassigned | The person's issues, then those without an assignee, are shown; the URL holds one `assignee` and restores it |
| ISS-05 | Search by title or by part of a number | Matching records are shown, `%` and `_` match literally, case and surrounding spaces are ignored; over-long and control-character searches find nothing; the URL holds `search` and restores it |
| ISS-06 | Sort by creation date and by update date | Records follow each captured order; the URL holds a non-default `sort` and restores it |
| ISS-07 | Move through the pages, or open a page past the end | Each page shows its records; the URL holds `page` and restores it; a page past the end redirects to the last page |
| ISS-08 | Switch to the grid view and back | The same records are shown as cards instead of a table; the URL holds `view=grid` and restores it |
| ISS-09 | Combine search, tab, filters, sort and view, then go back | The combined records are shown and restored; the back button returns to the previous state |
| ISS-10 | Combine a tab, a filter and a search that match nothing, then clear all filters and open All | The empty state replaces every row; clearing removes the filter and the search but keeps the tab and shows its records; All restores the full list |
| ISS-11 | Open or change the list while the backend is stopped | The error state is shown without any record, the JSON route answers 500 with its fixed body, and the removed bulk route answers 404 |
| ISS-12 | Retry while the backend is stopped, then after it runs again | The error state stays while it is stopped; Retry then restores the list |
| ISS-13 | Use tabs, a filter, the sort, the pages, a row's checkbox and Export JSON with the keyboard only | Each action works without a pointer and the focused control has a visible focus indicator |
| ISS-14 | Use the page in English with assistive technology | No axe violation at WCAG 2.1 A and AA in the list, grid, selection, menu, empty and error states, in both themes |
| ISS-15 | Use the page in Turkish with assistive technology | No axe violation at WCAG 2.1 A and AA in the list, grid, selection, menu, empty and error states, in both themes |
| ISS-16 | Open the loading, empty and error demo links | Each demo state is shown; loading and Retry then end in the real list |
| ISS-17 | Select some issues, with and without an assignee, and export them | The downloaded JSON equals exactly those records, in list order, without an API request; a status message confirms it; switching the view keeps the selection |
| ISS-18 | Select all issues on the page and export them | The downloaded JSON equals every record of that page |
| ISS-19 | Change the page, tab, filter, search or sort after selecting issues | The selection is cleared, and the next export holds only records selected afterwards |
| ISS-20 | Request the JSON route with every captured query | Each response has the captured records in order, with the captured `total` and `page` |
