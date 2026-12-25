# Components Feature Map

User journeys for `/{locale}/examples/components` (TEST-06). Each row has a Playwright test in `e2e/components.spec.ts` whose title starts with its ID; `guardrails/feature-maps.ts` compares both directions. Expected records come from `contract/parity/components.json`, captured before the mock was removed, and are served by the real Spring Boot backend and PostgreSQL.

"Restores" means that a reload of the same URL shows the same records and the same control state.

| ID | User action | Observable proof |
|---|---|---|
| COMP-01 | Pick a category, then another one | Only the last category's records are shown; the URL holds one `category` and restores it |
| COMP-02 | Pick a status, then All | The status's records are shown and restored; All removes `status` from the URL |
| COMP-03 | Check two frameworks | Records of either framework are shown; the URL repeats `framework` and restores both |
| COMP-04 | Search by name or description | Matching records are shown, `%` and `_` match literally, surrounding spaces are ignored; the URL holds `search` and restores it |
| COMP-05 | Sort by name, by status and by update date | Records follow each captured order; the URL holds a non-default `sort` and restores it |
| COMP-06 | Move through the pages, or open a page past the end | Each page shows its records; the URL holds `page` and restores it; a page past the end redirects to the last page |
| COMP-07 | Switch to the grid view and back | The same records are shown as cards; the URL holds `view=grid` and restores it |
| COMP-08 | Combine search, filters, sort and view, then go back | The combined records are shown and restored; the back button returns to the previous state |
| COMP-09 | Search for something that does not exist, then clear all filters | The empty state replaces every row; clearing restores the full list |
| COMP-10 | Open or change the list while the backend is stopped | The error state is shown without any record, and the JSON route answers 500 with its fixed body |
| COMP-11 | Retry while the backend is stopped, then after it runs again | The error state stays while it is stopped; Retry then restores the list |
| COMP-12 | Filter, sort and change the page with the keyboard only | Each action works without a pointer and the focused control has a visible focus indicator |
| COMP-13 | Use the page in English with assistive technology | No axe violation at WCAG 2.1 A and AA in the list, grid, menu, empty and error states, in both themes |
| COMP-14 | Use the page in Turkish with assistive technology | No axe violation at WCAG 2.1 A and AA in the list, grid, menu, empty and error states, in both themes |
| COMP-15 | Open the loading, empty and error demo links | Each demo state is shown; loading and Retry then end in the real list |
| COMP-16 | Request the JSON route with every captured query | Each response has the captured records in order, with the captured `total` and `page` |
