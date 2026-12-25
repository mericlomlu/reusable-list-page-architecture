import { readFileSync } from "node:fs";
import { expect, type Locator, type Page, test } from "@playwright/test";
import parity from "../contract/parity/issues.json" with { type: "json" };
import en from "../messages/en/issuesExample.json" with { type: "json" };
import enList from "../messages/en/listPage.json" with { type: "json" };
import tr from "../messages/tr/issuesExample.json" with { type: "json" };
import { startBackend, stopBackend } from "./backend-container.ts";
import {
  button,
  choose,
  expectAccessible,
  expectQuery,
  expectRestored,
  expectVisibleFocus,
  tabTo,
} from "./page-helpers.ts";

const PATH = "/en/examples/issues";
const API_PATH = "/api/issues";
const FIRST_PAGE = "sort-updated-page-1";
const FAILURE_BODY = '{"error":"Failed to load issues."}';

const RECORDS = new Map(parity.records.map((record) => [record.id, record]));

function parityCase(id: string) {
  const found = parity.cases.find((entry) => entry.id === id);
  if (!found) throw new Error(`No parity case ${id}.`);
  return found;
}

function recordsOf(recordIds: readonly string[]) {
  return recordIds.map((recordId) => {
    const record = RECORDS.get(recordId);
    if (!record) throw new Error(`No parity record ${recordId}.`);
    return record;
  });
}

/** Only rows and cards show `#number`; the hidden phone rows are left out. */
function recordNumbers(page: Page): Locator {
  return page
    .getByRole("main")
    .getByText(/^#\d+$/)
    .filter({ visible: true });
}

/** The page shows exactly the records of a captured case, in order. */
async function expectCase(page: Page, id: string): Promise<void> {
  await expect(recordNumbers(page)).toHaveText(
    recordsOf(parityCase(id).recordIds).map(({ number }) => `#${number}`),
  );
}

async function expectNoMatch(page: Page): Promise<void> {
  await expect(page.getByText(en.results.emptyFiltered.title)).toBeVisible();
  await expect(recordNumbers(page)).toHaveCount(0);
}

function tab(page: Page, name: string): Locator {
  return page
    .getByRole("navigation", { name: en.tabs.ariaLabel })
    .getByRole("link", { name, exact: true });
}

function searchField(page: Page): Locator {
  return page.getByRole("searchbox", { name: en.toolbar.searchLabel });
}

function pagination(page: Page): Locator {
  return page.getByRole("navigation", { name: enList.pagination.ariaLabel });
}

function selectionToolbar(page: Page): Locator {
  return page.getByRole("region", { name: enList.selectionToolbar.ariaLabel });
}

function rowCheckbox(page: Page, number: number): Locator {
  return page.getByRole("checkbox", {
    name: new RegExp(`^Select issue #${number}:`),
  });
}

/** Runs the action and returns the parsed content of the file it downloads. */
async function downloadedJson(
  page: Page,
  action: () => Promise<void>,
): Promise<unknown> {
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    action(),
  ]);
  expect(download.suggestedFilename()).toBe("issues.json");
  return JSON.parse(readFileSync(await download.path(), "utf8"));
}

function exportSelected(page: Page): Promise<unknown> {
  return downloadedJson(page, () => button(page, en.board.exportJson).click());
}

test("ISS-01 status tabs show their records and survive a reload", async ({
  page,
}) => {
  await page.goto(PATH);
  await expectCase(page, FIRST_PAGE);
  await expect(tab(page, "All")).toHaveAttribute("aria-current", "page");
  for (const [name, status] of [
    ["Open", "open"],
    ["In Progress", "in_progress"],
    ["Closed", "closed"],
  ]) {
    await tab(page, name).click();
    await expectRestored(page, `?status=${status}`, async () => {
      await expectCase(page, `filter-status-${status}`);
      await expect(tab(page, name)).toHaveAttribute("aria-current", "page");
      await expect(tab(page, "All")).not.toHaveAttribute("aria-current");
    });
  }
  await tab(page, "All").click();
  await expectQuery(page, "");
  await expectCase(page, FIRST_PAGE);
});

test("ISS-02 priority filter keeps one value and survives a reload", async ({
  page,
}) => {
  await page.goto(PATH);
  await choose(page, "Priority", "High");
  await expectQuery(page, "?priority=high");
  await expectCase(page, "filter-priority-high");
  await choose(page, /^Priority:/, "Low");
  await expectRestored(page, "?priority=low", async () => {
    await expectCase(page, "filter-priority-low");
    await expect(button(page, /^Priority:\s*Low$/)).toBeVisible();
  });
  await choose(page, /^Priority:/, "All");
  await expectQuery(page, "");
  await expectCase(page, FIRST_PAGE);
});

test("ISS-03 label filter keeps one value and survives a reload", async ({
  page,
}) => {
  await page.goto(PATH);
  await choose(page, "Label", "bug");
  await expectQuery(page, "?label=bug");
  await expectCase(page, "filter-label-bug");
  await choose(page, /^Label:/, "docs");
  await expectRestored(page, "?label=docs", async () => {
    await expectCase(page, "filter-label-docs");
    await expect(button(page, /^Label:\s*docs$/)).toBeVisible();
  });
});

test("ISS-04 assignee filter finds a person and unassigned issues", async ({
  page,
}) => {
  await page.goto(PATH);
  await choose(page, "Assignee", "Nora Vance");
  await expectRestored(page, "?assignee=nora-vance", async () => {
    await expectCase(page, "filter-assignee-nora-vance");
    await expect(button(page, /^Assignee:\s*Nora Vance$/)).toBeVisible();
  });
  await choose(page, /^Assignee:/, "Unassigned");
  await expectRestored(page, "?assignee=unassigned", async () => {
    await expectCase(page, "filter-assignee-unassigned");
    await expect(button(page, /^Assignee:\s*Unassigned$/)).toBeVisible();
  });
});

test("ISS-05 search matches title and number literally", async ({ page }) => {
  await page.goto(PATH);
  await searchField(page).fill("  EmPtY ");
  await expectCase(page, "search-mixed-case");
  for (const [search, id] of [
    ["filter", "search-title-only"],
    ["20", "search-number-only-partial"],
    ["186", "search-number-only-full"],
  ]) {
    await searchField(page).fill(search);
    await expectRestored(page, `?search=${search}`, async () => {
      await expectCase(page, id);
      await expect(searchField(page)).toHaveValue(search);
    });
  }
  // As wildcards, "%" and "_" would match these: "select-all" is in a title.
  for (const [search, query] of [
    ["%", "%25"],
    ["_", "_"],
    ["select_all", "select_all"],
    ["page%filter", "page%25filter"],
  ]) {
    await searchField(page).fill(search);
    await expectRestored(page, `?search=${query}`, () => expectNoMatch(page));
  }
  // Searches that the backend would reject or read as blank find nothing.
  for (const search of ["a".repeat(201), "%00", "20%00", "%1F"]) {
    await page.goto(`${PATH}?search=${search}`);
    await expectRestored(page, `?search=${search}`, () => expectNoMatch(page));
  }
});

test("ISS-06 every sort shows its order and survives a reload", async ({
  page,
}) => {
  await page.goto(`${PATH}?assignee=nora-vance`);
  await choose(page, /^Sort:/, "Created");
  await expectRestored(page, "?assignee=nora-vance&sort=created", async () => {
    await expectCase(page, "assignee-by-created");
    await expect(button(page, /^Sort:\s*Created$/)).toBeVisible();
  });
  await page.goto(`${PATH}?sort=created`);
  await expectCase(page, "sort-created-page-1");
  await choose(page, /^Sort:/, "Updated");
  await expectRestored(page, "", async () => {
    await expectCase(page, FIRST_PAGE);
    await expect(button(page, /^Sort:\s*Updated$/)).toBeVisible();
  });
});

test("ISS-07 pagination survives a reload and clamps a page past the end", async ({
  page,
}) => {
  const lastPage = pagination(page).getByRole("link", {
    name: "Page 4",
    exact: true,
  });
  await page.goto(PATH);
  await pagination(page).getByRole("link", { name: "Next page" }).click();
  await expectRestored(page, "?page=2", async () => {
    await expectCase(page, "sort-updated-page-2");
    await expect(page.getByText("Showing 9–16 of 26 issues")).toBeVisible();
  });
  await lastPage.click();
  await expectRestored(page, "?page=4", async () => {
    await expectCase(page, "sort-updated-page-4");
    await expect(lastPage).toHaveAttribute("aria-current", "page");
  });
  for (const overflow of ["5", "1000001", "99999999999999999999"]) {
    await page.goto(`${PATH}?page=${overflow}`);
    await expectRestored(page, "?page=4", () =>
      expectCase(page, "sort-updated-page-4"),
    );
  }
  await page.goto(`${PATH}?label=bug&page=9`);
  await expectRestored(page, "?label=bug&page=2", () =>
    expectCase(page, "filtered-overflow"),
  );
});

test("ISS-08 grid view survives a reload and switches back", async ({
  page,
}) => {
  const grid = button(page, enList.viewSwitcher.gridView);
  const table = page.getByRole("table", { name: en.results.listAriaLabel });
  await page.goto(PATH);
  await expect(grid).toHaveAttribute("aria-pressed", "false");
  await expect(table).toBeVisible();
  await grid.click();
  await expectRestored(page, "?view=grid", async () => {
    await expect(grid).toHaveAttribute("aria-pressed", "true");
    await expect(table).toHaveCount(0);
    await expectCase(page, FIRST_PAGE);
  });
  await button(page, enList.viewSwitcher.listView).click();
  await expectQuery(page, "");
  await expect(table).toBeVisible();
  await expectCase(page, FIRST_PAGE);
});

test("ISS-09 combined state survives a reload and the back button", async ({
  page,
}) => {
  await page.goto(`${PATH}?status=open&priority=high&label=bug`);
  await choose(page, "Assignee", "Priya Shah");
  await expectRestored(
    page,
    "?status=open&priority=high&label=bug&assignee=priya-shah",
    () => expectCase(page, "all-filters"),
  );

  const before = "?search=filter&status=open";
  await page.goto(PATH);
  await tab(page, "Open").click();
  await expectCase(page, "filter-status-open");
  await searchField(page).fill("filter");
  await expectQuery(page, before);
  await choose(page, /^Sort:/, "Created");
  await expectQuery(page, `${before}&sort=created`);
  await button(page, enList.viewSwitcher.gridView).click();
  await expectRestored(page, `${before}&sort=created&view=grid`, () =>
    expectCase(page, "search-and-filters-by-created"),
  );
  await page.goBack();
  await expectQuery(page, `${before}&sort=created`);
  await page.goBack();
  await expectQuery(page, before);
  await expect(button(page, /^Sort:\s*Updated$/)).toBeVisible();
});

test("ISS-10 empty state shows no stale row and can be cleared", async ({
  page,
}) => {
  await page.goto(`${PATH}?status=closed`);
  await expectCase(page, "filter-status-closed");
  await choose(page, "Label", "enhancement");
  await expectQuery(page, "?status=closed&label=enhancement");
  await expectNoMatch(page);
  await searchField(page).fill("filter");
  await expectQuery(page, "?search=filter&status=closed&label=enhancement");
  await expectNoMatch(page);
  // The tab is not a filter to the user, so clearing the filters keeps it.
  await page.getByRole("link", { name: en.results.clearAllFilters }).click();
  await expectQuery(page, "?status=closed");
  await expectCase(page, "filter-status-closed");
  await expect(searchField(page)).toHaveValue("");
  await tab(page, "All").click();
  await expectQuery(page, "");
  await expectCase(page, FIRST_PAGE);
});

async function expectErrorState(page: Page): Promise<void> {
  // Next.js has an empty alert of its own, the route announcer.
  await expect(
    page.getByRole("alert").filter({ hasText: en.error.title }),
  ).toBeVisible();
  await expect(recordNumbers(page)).toHaveCount(0);
}

test.describe("with the backend stopped", () => {
  test.afterEach(startBackend);

  test("ISS-11 an unreachable backend shows the error state only", async ({
    page,
    request,
  }) => {
    await page.goto(PATH);
    await expectCase(page, FIRST_PAGE);
    stopBackend();
    await choose(page, /^Sort:/, "Created");
    await expectErrorState(page);
    await page.goto(`${PATH}?status=open`);
    await expectErrorState(page);

    const list = await request.get(API_PATH);
    expect(list.status()).toBe(500);
    expect(await list.text()).toBe(FAILURE_BODY);
    const bulk = await request.post(`${API_PATH}/bulk`, {
      data: { ids: ["issue-201"], status: "closed" },
    });
    expect(bulk.status()).toBe(404);
  });

  test("ISS-12 Retry restores the list once the backend is back", async ({
    page,
  }) => {
    const retry = button(page, en.error.retry);
    stopBackend();
    await page.goto(`${PATH}?status=closed`);
    await expectErrorState(page);
    await retry.click();
    await expectErrorState(page);
    await startBackend();
    await expectErrorState(page);
    await retry.click();
    await expectCase(page, "filter-status-closed");
    await expect(retry).toHaveCount(0);
    await expectQuery(page, "?status=closed");
  });
});

test("ISS-13 tabs, filter, sort, pages, selection and export by keyboard", async ({
  page,
}) => {
  await page.goto(PATH);
  await expectCase(page, FIRST_PAGE);
  await tabTo(page, tab(page, "Open"));
  await page.keyboard.press("Enter");
  await expectQuery(page, "?status=open");
  await expectCase(page, "filter-status-open");
  await tabTo(page, tab(page, "All"), "Shift+Tab");
  await page.keyboard.press("Enter");
  await expectQuery(page, "");
  await expectCase(page, FIRST_PAGE);

  await tabTo(page, button(page, "Label"));
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitemradio", { name: "All" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("menuitemradio", { name: "bug" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expectQuery(page, "?label=bug");
  await expectCase(page, "filter-label-bug");
  await expectVisibleFocus(button(page, /^Label:/));

  await tabTo(page, button(page, /^Sort:/));
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("menuitemradio", { name: "Updated" }),
  ).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expectQuery(page, "?label=bug&sort=created");
  await expectVisibleFocus(button(page, /^Sort:/));

  await tabTo(
    page,
    pagination(page).getByRole("link", { name: "Page 2", exact: true }),
  );
  await page.keyboard.press("Enter");
  await expectQuery(page, "?label=bug&sort=created&page=2");
  await expect(page.getByText("Showing 9–11 of 11")).toBeVisible();

  const row = rowCheckbox(page, 181);
  await tabTo(page, row, "Shift+Tab");
  await page.keyboard.press("Space");
  await expect(row).toBeChecked();
  const exportButton = button(page, en.board.exportJson);
  await tabTo(page, exportButton, "Shift+Tab");
  const exported = await downloadedJson(page, () =>
    page.keyboard.press("Enter"),
  );
  expect(exported).toEqual(recordsOf(["issue-181"]));
  await expectVisibleFocus(exportButton);
});

async function expectAccessibleStates(
  page: Page,
  locale: "en" | "tr",
  messages: typeof en | typeof tr,
): Promise<void> {
  const path = `/${locale}/examples/issues`;
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    for (const query of ["", "?status=open&label=bug", "?view=grid"]) {
      await page.goto(`${path}${query}`);
      await expect(recordNumbers(page)).not.toHaveCount(0);
      await expectAccessible(page, `${colorScheme} ${query || "list"}`);
      // The last checkbox is a row or card in both views.
      await page.getByRole("checkbox").last().click();
      await button(page, messages.board.exportJson).click();
      await expect(button(page, messages.board.dismiss)).toBeVisible();
      await expectAccessible(page, `${colorScheme} ${query} selection`);
    }
    await button(page, messages.filters.priorityLabel).click();
    await expect(page.getByRole("menu")).toBeVisible();
    await expectAccessible(page, `${colorScheme} menu`);
    await page.goto(`${path}?search=zzz-no-match`);
    await expect(
      page.getByText(messages.results.emptyFiltered.title),
    ).toBeVisible();
    await expectAccessible(page, `${colorScheme} empty`);
    await page.goto(`${path}?demoState=error`);
    await expect(page.getByText(messages.error.title)).toBeVisible();
    await expectAccessible(page, `${colorScheme} error`);
  }
}

test("ISS-14 no axe violation in English", async ({ page }) => {
  await expectAccessibleStates(page, "en", en);
});

test("ISS-15 no axe violation in Turkish", async ({ page }) => {
  await expectAccessibleStates(page, "tr", tr);
});

test("ISS-16 demo states are shown and lead back to real data", async ({
  page,
}) => {
  await page.goto(`${PATH}?demoState=empty`);
  await expect(page.getByText(en.results.emptyDefault.title)).toBeVisible();
  await expect(recordNumbers(page)).toHaveCount(0);

  await page.goto(`${PATH}?demoState=error`);
  await expectErrorState(page);
  await button(page, en.error.retry).click();
  await expectQuery(page, "");
  await expectCase(page, FIRST_PAGE);

  await page.goto(`${PATH}?demoState=loading`, { waitUntil: "commit" });
  await expect(page.getByText(en.loadingLabel)).toBeAttached();
  await expectCase(page, FIRST_PAGE);
});

test("ISS-17 the export holds exactly the selected records", async ({
  page,
}) => {
  await page.goto(PATH);
  await expectCase(page, FIRST_PAGE);
  await expect(selectionToolbar(page)).toHaveCount(0);
  // Checked from the bottom up: the file follows the list, not the clicks.
  for (const number of [197, 200, 201]) {
    await rowCheckbox(page, number).click();
  }
  await rowCheckbox(page, 200).click();
  await expect(selectionToolbar(page)).toContainText("2 selected");

  const apiRequests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/")) apiRequests.push(request.url());
  });
  const expected = recordsOf(["issue-201", "issue-197"]);
  expect(expected.map(({ assignee }) => assignee?.id ?? null)).toEqual([
    "nora-vance",
    null,
  ]);
  expect(await exportSelected(page)).toEqual(expected);
  await expect(page.getByText("Exported 2 issues as JSON.")).toBeVisible();
  expect(apiRequests).toEqual([]);

  // The view is not part of the result set, so the selection stays.
  await button(page, enList.viewSwitcher.gridView).click();
  await expectQuery(page, "?view=grid");
  await expect(rowCheckbox(page, 197)).toBeChecked();
  await rowCheckbox(page, 201).click();
  expect(await exportSelected(page)).toEqual(recordsOf(["issue-197"]));
  await expect(page.getByText("Exported 1 issue as JSON.")).toBeVisible();
  await button(page, en.board.dismiss).click();
  await expect(page.getByText("Exported 1 issue as JSON.")).toHaveCount(0);
});

test("ISS-18 select all exports every record of the page", async ({ page }) => {
  await page.goto(PATH);
  const selectAll = page.getByRole("checkbox", {
    name: en.table.selectAllOnPage,
  });
  await selectAll.click();
  await expect(selectionToolbar(page)).toContainText("8 selected");
  const firstPage = recordsOf(parityCase(FIRST_PAGE).recordIds);
  expect(await exportSelected(page)).toEqual(firstPage);

  await page
    .getByRole("checkbox", { name: en.table.deselectAllOnPage })
    .click();
  await expect(selectionToolbar(page)).toHaveCount(0);
  await rowCheckbox(page, 198).click();
  await expect(selectAll).toHaveAttribute("aria-checked", "mixed");
  await button(page, "Select all 8 issues on this page").click();
  expect(await exportSelected(page)).toEqual(firstPage);
});

test("ISS-19 a changed list drops the selection from the export", async ({
  page,
}) => {
  const changes: [string, string, () => Promise<void>][] = [
    [
      "?page=2",
      "sort-updated-page-2",
      () => pagination(page).getByRole("link", { name: "Next page" }).click(),
    ],
    [
      "?status=closed",
      "filter-status-closed",
      () => tab(page, "Closed").click(),
    ],
    ["?label=docs", "filter-label-docs", () => choose(page, "Label", "docs")],
    [
      "?search=filter",
      "search-title-only",
      () => searchField(page).fill("filter"),
    ],
    [
      "?sort=created",
      "sort-created-page-1",
      () => choose(page, /^Sort:/, "Created"),
    ],
  ];
  for (const [query, id, change] of changes) {
    await page.goto(PATH);
    await rowCheckbox(page, 201).click();
    await rowCheckbox(page, 197).click();
    await expect(selectionToolbar(page)).toContainText("2 selected");
    await change();
    await expectQuery(page, query);
    await expectCase(page, id);
    await expect(selectionToolbar(page)).toHaveCount(0);

    const [last] = recordsOf(parityCase(id).recordIds).slice(-1);
    await rowCheckbox(page, last.number).click();
    expect(await exportSelected(page), query).toEqual([last]);
  }
});

test("ISS-20 the JSON route answers every captured query", async ({
  request,
}) => {
  expect(parity.cases).toHaveLength(46);
  for (const { id, query, recordIds, total, page } of parity.cases) {
    const params = new URLSearchParams({
      search: query.search,
      sort: query.sort,
      page: String(query.page),
    });
    for (const [key, values] of Object.entries(query.filters)) {
      for (const value of values) params.append(key, value);
    }
    const response = await request.get(`${API_PATH}?${params}`);
    expect(response.status(), id).toBe(200);
    expect(await response.json(), id).toEqual({
      records: recordsOf(recordIds),
      total,
      page,
    });
  }
});
