import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page, test } from "@playwright/test";
import parity from "../contract/parity/components.json" with { type: "json" };
import en from "../messages/en/componentsExample.json" with { type: "json" };
import enList from "../messages/en/listPage.json" with { type: "json" };
import tr from "../messages/tr/componentsExample.json" with { type: "json" };
import { startBackend, stopBackend } from "./backend-container.ts";

const PATH = "/en/examples/components";
const API_PATH = "/api/components";
const FIRST_PAGE = "sort-updated-page-1";
const FAILURE_BODY = '{"error":"Failed to load components."}';
/** Every row and card shows `category/id`, and nothing else has that form. */
const RECORD_KEY =
  /^(?:forms|navigation|feedback|data-display|overlays)\/[a-z-]+$/;

const RECORDS = new Map(parity.records.map((record) => [record.id, record]));

function parityCase(id: string) {
  const found = parity.cases.find((entry) => entry.id === id);
  if (!found) throw new Error(`No parity case ${id}.`);
  return found;
}

function recordKeys(page: Page): Locator {
  return page.getByRole("main").getByText(RECORD_KEY);
}

/** The page shows exactly the records of a captured case, in order. */
async function expectCase(page: Page, id: string): Promise<void> {
  const { recordIds } = parityCase(id);
  await expect(recordKeys(page)).toHaveText(
    recordIds.map(
      (recordId) => `${RECORDS.get(recordId)?.category}/${recordId}`,
    ),
  );
}

async function expectQuery(page: Page, query: string): Promise<void> {
  await expect(page).toHaveURL((url) => url.search === query);
}

/** Checks a state, reloads the URL and checks that the state came back. */
async function expectRestored(
  page: Page,
  query: string,
  expectState: () => Promise<void>,
): Promise<void> {
  await expectQuery(page, query);
  await expectState();
  await page.reload();
  await expectQuery(page, query);
  await expectState();
}

function button(page: Page, name: string | RegExp): Locator {
  return page.getByRole("button", { name, exact: true });
}

async function choose(
  page: Page,
  trigger: string | RegExp,
  option: string,
): Promise<void> {
  await button(page, trigger).click();
  await page.getByRole("menuitemradio", { name: option, exact: true }).click();
}

function searchField(page: Page): Locator {
  return page.getByRole("searchbox", { name: en.toolbar.searchLabel });
}

test("COMP-01 category filter keeps one value and survives a reload", async ({
  page,
}) => {
  await page.goto(PATH);
  await expectCase(page, FIRST_PAGE);
  await choose(page, "Category", "Forms");
  await expectQuery(page, "?category=forms");
  await expectCase(page, "filter-category-forms");
  await choose(page, /^Category:/, "Overlays");
  await expectRestored(page, "?category=overlays", async () => {
    await expectCase(page, "filter-category-overlays");
    await expect(button(page, /^Category:\s*Overlays$/)).toBeVisible();
  });
});

test("COMP-02 status filter survives a reload and can be removed", async ({
  page,
}) => {
  await page.goto(PATH);
  await choose(page, "Status", "Deprecated");
  await expectRestored(page, "?status=deprecated", async () => {
    await expectCase(page, "filter-status-deprecated");
    await expect(button(page, /^Status:\s*Deprecated$/)).toBeVisible();
  });
  await choose(page, /^Status:/, "All");
  await expectQuery(page, "");
  await expectCase(page, FIRST_PAGE);
});

test("COMP-03 framework filter combines values and survives a reload", async ({
  page,
}) => {
  const trigger = button(page, /^Framework.* filter/);
  await page.goto(PATH);
  await trigger.click();
  await page.getByRole("checkbox", { name: "Vue" }).click();
  await expectQuery(page, "?framework=vue");
  await expectCase(page, "filter-framework-vue");
  await page.getByRole("checkbox", { name: "Svelte" }).click();
  await expectRestored(page, "?framework=vue&framework=svelte", async () => {
    await expectCase(page, "framework-two-values");
    await expect(trigger).toHaveAccessibleName("Framework: 2 selected, filter");
  });
  await trigger.click();
  await expect(page.getByRole("checkbox", { name: "Vue" })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: "Svelte" })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: "React" })).not.toBeChecked();
});

test("COMP-04 search matches literally and survives a reload", async ({
  page,
}) => {
  await page.goto(PATH);
  await searchField(page).fill("  cOmBoBoX ");
  await expectCase(page, "search-mixed-case");
  await searchField(page).fill("menu");
  await expectRestored(page, "?search=menu", async () => {
    await expectCase(page, "search-across-columns");
    await expect(searchField(page)).toHaveValue("menu");
  });
  // "tab_group" would match "Tab Group" if "_" were a wildcard.
  await searchField(page).fill("tab_group");
  await expectQuery(page, "?search=tab_group");
  await expect(page.getByText(en.results.emptyFiltered.title)).toBeVisible();
  await expect(recordKeys(page)).toHaveCount(0);
  // Searches that the backend would reject or read as blank find nothing.
  for (const search of ["a".repeat(201), "%00", "tab%00", "%1F"]) {
    await page.goto(`${PATH}?search=${search}`);
    await expect(page.getByText(en.results.emptyFiltered.title)).toBeVisible();
    await expect(recordKeys(page)).toHaveCount(0);
  }
});

test("COMP-05 every sort shows its order and survives a reload", async ({
  page,
}) => {
  await page.goto(PATH);
  await choose(page, /^Sort:/, "Name");
  await expectRestored(page, "?sort=name", () =>
    expectCase(page, "sort-name-page-1"),
  );
  await choose(page, /^Sort:/, "Status");
  await expectRestored(page, "?sort=status", async () => {
    await expectCase(page, "sort-status-page-1");
    await expect(button(page, /^Sort:\s*Status$/)).toBeVisible();
  });
  await choose(page, /^Sort:/, "Updated");
  await expectQuery(page, "");
  await expectCase(page, FIRST_PAGE);
});

test("COMP-06 pagination survives a reload and clamps a page past the end", async ({
  page,
}) => {
  const pagination = page.getByRole("navigation", {
    name: enList.pagination.ariaLabel,
  });
  await page.goto(PATH);
  await pagination.getByRole("link", { name: "Next page" }).click();
  await expectRestored(page, "?page=2", async () => {
    await expectCase(page, "sort-updated-page-2");
    await expect(page.getByText("Showing 9–16 of 30 components")).toBeVisible();
  });
  await pagination.getByRole("link", { name: "Page 4", exact: true }).click();
  await expectRestored(page, "?page=4", async () => {
    await expectCase(page, "sort-updated-page-4");
    await expect(
      pagination.getByRole("link", { name: "Page 4", exact: true }),
    ).toHaveAttribute("aria-current", "page");
  });
  for (const overflow of ["5", "1000001", "99999999999999999999"]) {
    await page.goto(`${PATH}?page=${overflow}`);
    await expectQuery(page, "?page=4");
    await expectCase(page, "sort-updated-page-4");
  }
  await page.goto(`${PATH}?category=forms&page=9`);
  await expectQuery(page, "?category=forms&page=2");
  await expectCase(page, "filtered-overflow");
});

test("COMP-07 grid view survives a reload and switches back", async ({
  page,
}) => {
  const grid = button(page, enList.viewSwitcher.gridView);
  await page.goto(PATH);
  await expect(grid).toHaveAttribute("aria-pressed", "false");
  await grid.click();
  await expectRestored(page, "?view=grid", async () => {
    await expect(grid).toHaveAttribute("aria-pressed", "true");
    await expectCase(page, FIRST_PAGE);
    // Only cards show the description.
    const [first] = parityCase(FIRST_PAGE).recordIds;
    const description = RECORDS.get(first)?.description ?? "";
    await expect(page.getByText(description)).toBeVisible();
  });
  await button(page, enList.viewSwitcher.listView).click();
  await expectQuery(page, "");
  await expectCase(page, FIRST_PAGE);
});

test("COMP-08 combined state survives a reload and the back button", async ({
  page,
}) => {
  const before = "?search=select&category=forms";
  await page.goto(PATH);
  await choose(page, "Category", "Forms");
  await expectCase(page, "filter-category-forms");
  await searchField(page).fill("select");
  await expectQuery(page, before);
  await choose(page, /^Sort:/, "Status");
  await expectQuery(page, `${before}&sort=status`);
  await button(page, enList.viewSwitcher.gridView).click();
  await expectRestored(page, `${before}&sort=status&view=grid`, () =>
    expectCase(page, "search-and-filters-by-status"),
  );
  await page.goBack();
  await expectQuery(page, `${before}&sort=status`);
  await page.goBack();
  await expectQuery(page, before);
  await expect(button(page, /^Sort:\s*Updated$/)).toBeVisible();
});

test("COMP-09 empty state shows no stale row and can be cleared", async ({
  page,
}) => {
  await page.goto(`${PATH}?category=feedback`);
  await expectCase(page, "filter-category-feedback");
  await searchField(page).fill("zzz-no-match");
  await expect(page.getByText(en.results.emptyFiltered.title)).toBeVisible();
  await expect(recordKeys(page)).toHaveCount(0);
  await page.getByRole("link", { name: en.results.clearAllFilters }).click();
  await expectQuery(page, "");
  await expectCase(page, FIRST_PAGE);
  await expect(searchField(page)).toHaveValue("");
});

async function expectErrorState(page: Page): Promise<void> {
  // Next.js has an empty alert of its own, the route announcer.
  await expect(
    page.getByRole("alert").filter({ hasText: en.error.title }),
  ).toBeVisible();
  await expect(recordKeys(page)).toHaveCount(0);
}

test.describe("with the backend stopped", () => {
  test.afterEach(startBackend);

  test("COMP-10 an unreachable backend shows the error state only", async ({
    page,
    request,
  }) => {
    await page.goto(PATH);
    await expectCase(page, FIRST_PAGE);
    stopBackend();
    await choose(page, /^Sort:/, "Name");
    await expectErrorState(page);
    await page.goto(`${PATH}?status=beta`);
    await expectErrorState(page);

    const response = await request.get(API_PATH);
    expect(response.status()).toBe(500);
    expect(await response.text()).toBe(FAILURE_BODY);
  });

  test("COMP-11 Retry restores the list once the backend is back", async ({
    page,
  }) => {
    const retry = button(page, en.error.retry);
    stopBackend();
    await page.goto(`${PATH}?status=beta`);
    await expectErrorState(page);
    await retry.click();
    await expectErrorState(page);
    await startBackend();
    await expectErrorState(page);
    await retry.click();
    await expectCase(page, "filter-status-beta");
    await expect(retry).toHaveCount(0);
    await expectQuery(page, "?status=beta");
  });
});

/** Moves focus with Tab alone and checks that the focus can be seen. */
async function tabTo(page: Page, target: Locator): Promise<void> {
  for (let presses = 0; presses < 60; presses += 1) {
    await page.keyboard.press("Tab");
    if (await target.evaluate((node) => node === document.activeElement)) {
      return expectVisibleFocus(target);
    }
  }
  throw new Error("Tab never reached the control.");
}

/** The search field draws its outline on the box around the input. */
async function expectVisibleFocus(target: Locator): Promise<void> {
  await expect(target).toBeFocused();
  await expect(target).toBeInViewport();
  const hasOutline = await target.evaluate((node) =>
    [node, node.parentElement].some((element) => {
      if (!element) return false;
      const { outlineStyle, outlineWidth } = getComputedStyle(element);
      return outlineStyle !== "none" && Number.parseFloat(outlineWidth) >= 1;
    }),
  );
  expect(hasOutline).toBe(true);
}

test("COMP-12 filter, sort and page with the keyboard only", async ({
  page,
}) => {
  const { total } = parityCase("filter-category-forms");
  await page.goto(PATH);
  await expectCase(page, FIRST_PAGE);
  await tabTo(page, searchField(page));

  await tabTo(page, button(page, "Category"));
  await page.keyboard.press("Enter");
  const forms = page.getByRole("menuitemradio", { name: "Forms" });
  await expect(forms).toBeVisible();
  await expect(page.getByRole("menuitemradio", { name: "All" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(forms).toBeFocused();
  await page.keyboard.press("Enter");
  await expectQuery(page, "?category=forms");
  await expectCase(page, "filter-category-forms");
  await expectVisibleFocus(button(page, /^Category:/));

  await tabTo(page, button(page, /^Sort:/));
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("menuitemradio", { name: "Updated" }),
  ).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expectQuery(page, "?category=forms&sort=name");
  await expectVisibleFocus(button(page, /^Sort:/));

  await tabTo(page, page.getByRole("link", { name: "Next page" }));
  await page.keyboard.press("Enter");
  await expectQuery(page, "?category=forms&sort=name&page=2");
  await expect(page.getByText(`Showing 9–${total} of ${total}`)).toBeVisible();
});

async function expectAccessible(page: Page, state: string): Promise<void> {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  const found = violations.flatMap(({ id, nodes }) =>
    nodes.map(({ html, failureSummary }) => ({ id, html, failureSummary })),
  );
  expect(found, state).toEqual([]);
}

async function expectAccessibleStates(
  page: Page,
  locale: "en" | "tr",
  messages: typeof en | typeof tr,
): Promise<void> {
  const path = `/${locale}/examples/components`;
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    for (const query of [
      "",
      "?category=forms&framework=vue",
      "?framework=vue&framework=svelte&view=grid",
    ]) {
      await page.goto(`${path}${query}`);
      await expect(recordKeys(page)).not.toHaveCount(0);
      await expectAccessible(page, `${colorScheme} ${query || "list"}`);
    }
    await button(page, messages.filters.categoryLabel).click();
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

test("COMP-13 no axe violation in English", async ({ page }) => {
  await expectAccessibleStates(page, "en", en);
});

test("COMP-14 no axe violation in Turkish", async ({ page }) => {
  await expectAccessibleStates(page, "tr", tr);
});

test("COMP-15 demo states are shown and lead back to real data", async ({
  page,
}) => {
  await page.goto(`${PATH}?demoState=empty`);
  await expect(page.getByText(en.results.emptyDefault.title)).toBeVisible();
  await expect(recordKeys(page)).toHaveCount(0);

  await page.goto(`${PATH}?demoState=error`);
  await expectErrorState(page);
  await button(page, en.error.retry).click();
  await expectQuery(page, "");
  await expectCase(page, FIRST_PAGE);

  await page.goto(`${PATH}?demoState=loading`, { waitUntil: "commit" });
  await expect(page.getByText(en.loadingLabel)).toBeAttached();
  await expectCase(page, FIRST_PAGE);
});

test("COMP-16 the JSON route answers every captured query", async ({
  request,
}) => {
  expect(parity.cases.length).toBeGreaterThan(0);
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
      records: recordIds.map((recordId) => RECORDS.get(recordId)),
      total,
      page,
    });
  }
});
