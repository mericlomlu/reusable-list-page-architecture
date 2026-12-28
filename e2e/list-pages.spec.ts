import { expect, type Page, test } from "@playwright/test";

const LISTS = [
  { name: "components", total: 30, search: "Search components" },
  { name: "issues", total: 26, search: "Search issues" },
  { name: "deployments", total: 26, search: "Search deployments" },
  { name: "packages", total: 18, search: "Search packages" },
] as const;

function range(page: Page, text: string) {
  return page.getByText(text, { exact: true });
}

function param(page: Page, key: string) {
  return () => new URL(page.url()).searchParams.getAll(key);
}

/** Delays client-side navigations, as a slow backend would. */
async function delayNavigations(page: Page, delayMs: number) {
  await page.route("**/*", async (route) => {
    if (route.request().headers().rsc) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
    await route.continue();
  });
}

for (const { name, total, search } of LISTS) {
  test.describe(name, () => {
    test("paginates and stays back/forward navigable", async ({ page }) => {
      await page.goto(`/en/examples/${name}`);
      await expect(
        range(page, `Showing 1–8 of ${total} ${name}`),
      ).toBeVisible();

      await page.getByRole("link", { name: "Next page" }).click();
      await expect(
        range(page, `Showing 9–16 of ${total} ${name}`),
      ).toBeVisible();
      await expect.poll(param(page, "page")).toEqual(["2"]);

      await page.goBack();
      await expect(
        range(page, `Showing 1–8 of ${total} ${name}`),
      ).toBeVisible();
      await page.goForward();
      await expect(
        range(page, `Showing 9–16 of ${total} ${name}`),
      ).toBeVisible();
    });

    test("redirects an out-of-range page to the last one", async ({ page }) => {
      await page.goto(`/en/examples/${name}?page=999999999999`);
      const lastPage = Math.ceil(total / 8);
      await expect.poll(param(page, "page")).toEqual([String(lastPage)]);
      await expect(
        range(
          page,
          `Showing ${(lastPage - 1) * 8 + 1}–${total} of ${total} ${name}`,
        ),
      ).toBeVisible();
    });

    test("keeps the language when redirecting to the last page", async ({
      request,
    }) => {
      // The response body, because a browser recovers through the locale cookie.
      const response = await request.get(`/tr/examples/${name}?page=99`);
      const target = (await response.text()).match(/url=([^"]+)/)?.[1];
      expect(target).toBe(`/tr/examples/${name}?page=${Math.ceil(total / 8)}`);
    });

    test("search with no match shows the empty state", async ({ page }) => {
      await page.goto(`/en/examples/${name}`);
      await page.getByRole("searchbox", { name: search }).fill("zzz%_");
      await expect.poll(param(page, "search")).toEqual(["zzz%_"]);
      await expect(
        page.getByText(`No ${name} match these filters`),
      ).toBeVisible();
    });

    test("treats LIKE wildcards as plain text", async ({ page }) => {
      await page.goto(`/en/examples/${name}?search=%25`);
      await expect(
        page.getByText(`No ${name} match these filters`),
      ).toBeVisible();
    });

    test("switches view without losing the page", async ({ page }) => {
      await page.goto(`/en/examples/${name}?page=2`);
      await page.getByRole("button", { name: "Grid view" }).click();
      await expect.poll(param(page, "view")).toEqual(["grid"]);
      await expect(
        range(page, `Showing 9–16 of ${total} ${name}`),
      ).toBeVisible();
    });

    test("simulated error recovers through retry", async ({ page }) => {
      await page.goto(`/en/examples/${name}?demoState=error`);
      await page.getByRole("button", { name: "Retry" }).click();
      await expect(
        range(page, `Showing 1–8 of ${total} ${name}`),
      ).toBeVisible();
      await expect.poll(param(page, "demoState")).toEqual([]);
    });

    for (const query of ["demoState=empty", "demoState=empty&page=2"]) {
      test(`simulated empty state with ?${query}`, async ({ page }) => {
        await page.goto(`/en/examples/${name}?${query}`);
        await expect(
          page.getByText(
            name === "packages" ? "No packages tracked yet" : `No ${name} yet`,
          ),
        ).toBeVisible();
        expect(new URL(page.url()).search).toBe(`?${query}`);
      });
    }

    test("renders in Turkish on a phone", async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto(`/tr/examples/${name}?page=2`);
      await expect(page.locator("html")).toHaveAttribute("lang", "tr");
      await expect(
        page.getByText(new RegExp(`${total}`)).first(),
      ).toBeVisible();
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      expect(overflow).toBe(0);
    });
  });
}

test("sort is applied from the menu", async ({ page }) => {
  await page.goto("/en/examples/components");
  await page.getByRole("button", { name: /^Sort:/ }).click();
  await page.getByRole("menuitemradio", { name: "Name" }).click();
  await expect.poll(param(page, "sort")).toEqual(["name"]);
  const items = page.getByRole("list", { name: "Components" });
  await expect(items.getByRole("listitem").first()).toContainText(
    "Avatar Stack",
  );
});

test("issue tabs filter by status and keep the search", async ({ page }) => {
  await page.goto("/en/examples/issues?search=the");
  await page
    .getByRole("navigation", { name: "Issue status" })
    .getByRole("link", { name: "Closed" })
    .click();
  await expect.poll(param(page, "status")).toEqual(["closed"]);
  await expect.poll(param(page, "search")).toEqual(["the"]);
});

test("switching language keeps every value of a repeated filter", async ({
  page,
}) => {
  await page.goto("/en/examples/components?framework=react&framework=vue");
  await page.getByRole("button", { name: "tr", exact: true }).click();
  await expect(page).toHaveURL(/\/tr\/examples\/components/);
  await expect.poll(param(page, "framework")).toEqual(["react", "vue"]);
});

test("ignores a NUL character in the search", async ({ page }) => {
  await page.goto("/en/examples/components?search=tab%00le");
  await expect(range(page, "Showing 1–1 of 1 components")).toBeVisible();
});

test("keeps text typed while a search is loading", async ({ page }) => {
  await page.goto("/en/examples/components");
  // Shorter than the debounce, so "tab" comes back before "table" is sent.
  await delayNavigations(page, 200);
  const field = page.getByRole("searchbox", { name: "Search components" });
  const firstSearch = page.waitForRequest(/search=tab/);
  await field.pressSequentially("tab");
  await firstSearch;
  await field.pressSequentially("le");
  await expect.poll(param(page, "search")).toEqual(["table"]);
  await expect(field).toHaveValue("table");
});

test("keeps a space typed before a pause", async ({ page }) => {
  await page.goto("/en/examples/components");
  const field = page.getByRole("searchbox", { name: "Search components" });
  await field.pressSequentially("date ");
  await expect.poll(param(page, "search")).toEqual(["date"]);
  await page.waitForTimeout(500);
  await field.pressSequentially("pick");
  await expect.poll(param(page, "search")).toEqual(["date pick"]);
  await expect(field).toHaveValue("date pick");
});

test("going back restores a cleared search", async ({ page }) => {
  await page.goto("/en/examples/components");
  const field = page.getByRole("searchbox", { name: "Search components" });
  await field.fill("tab");
  await expect.poll(param(page, "search")).toEqual(["tab"]);
  await page.getByRole("button", { name: "Grid view" }).click();
  await expect.poll(param(page, "view")).toEqual(["grid"]);
  await page.getByRole("button", { name: "Clear search" }).click();
  await expect.poll(param(page, "search")).toEqual([]);

  await page.goBack();
  await expect(field).toHaveValue("tab");
  // Longer than the debounce, so a wrong follow-up search would show.
  await page.waitForTimeout(600);
  expect(param(page, "search")()).toEqual(["tab"]);
  await expect(field).toHaveValue("tab");
});

test("clearing all filters empties the search field", async ({ page }) => {
  await page.goto("/en/examples/components");
  const field = page.getByRole("searchbox", { name: "Search components" });
  await field.fill("zzz");
  await expect.poll(param(page, "search")).toEqual(["zzz"]);
  await page.getByRole("link", { name: "Clear all filters" }).click();
  await expect.poll(param(page, "search")).toEqual([]);
  await expect(field).toHaveValue("");
});

test("keeps every filter picked while the list is loading", async ({
  page,
}) => {
  await page.goto("/en/examples/components");
  await delayNavigations(page, 500);
  await page.getByRole("button", { name: /^Framework/ }).click();
  const firstChange = page.waitForRequest(/framework=react/);
  await page.getByRole("checkbox", { name: "React" }).click();
  await firstChange;
  await page.getByRole("checkbox", { name: "Vue" }).click();
  await expect.poll(param(page, "framework")).toEqual(["react", "vue"]);
});

test("keeps a loading search when the view changes", async ({ page }) => {
  await page.goto("/en/examples/components");
  await delayNavigations(page, 500);
  const field = page.getByRole("searchbox", { name: "Search components" });
  const search = page.waitForRequest(/search=tab/);
  await field.fill("tab");
  await search;
  await page.getByRole("button", { name: "Grid view" }).click();
  await expect.poll(param(page, "view")).toEqual(["grid"]);
  expect(param(page, "search")()).toEqual(["tab"]);
  await expect(field).toHaveValue("tab");
});

test("going back while a search is loading drops it", async ({ page }) => {
  await page.goto("/en/examples/components");
  await page.getByRole("button", { name: "Grid view" }).click();
  await expect.poll(param(page, "view")).toEqual(["grid"]);
  await delayNavigations(page, 500);
  const field = page.getByRole("searchbox", { name: "Search components" });
  const search = page.waitForRequest(/search=tab/);
  await field.fill("tab");
  await search;
  await page.goBack();
  await expect(field).toHaveValue("");
  // Longer than the delay and the debounce, so a late search would show.
  await page.waitForTimeout(1000);
  expect(new URL(page.url()).search).toBe("");
  await expect(field).toHaveValue("");
});

test("a link followed while a change is loading replaces it", async ({
  page,
}) => {
  await page.goto("/en/examples/components");
  await delayNavigations(page, 500);
  const gridView = page.getByRole("button", { name: "Grid view" });
  const change = page.waitForRequest(/view=grid/);
  await gridView.click();
  await change;
  await page.getByRole("link", { name: "Next page" }).click();
  await expect.poll(param(page, "page")).toEqual(["2"]);
  expect(param(page, "view")()).toEqual([]);
  await expect(gridView).toHaveAttribute("aria-pressed", "false");
});

test("searching while a filter is loading keeps the way back", async ({
  page,
}) => {
  await page.goto("/en/examples/components");
  await delayNavigations(page, 800);
  const change = page.waitForRequest(/view=grid/);
  await page.getByRole("button", { name: "Grid view" }).click();
  await change;
  await page.getByRole("searchbox", { name: "Search components" }).fill("tab");
  await expect.poll(param(page, "search")).toEqual(["tab"]);
  expect(param(page, "view")()).toEqual(["grid"]);

  await page.goBack();
  await expect(page).toHaveURL(/\/en\/examples\/components$/);
  await expect(range(page, "Showing 1–8 of 30 components")).toBeVisible();
});

test("the query strip matches the URL after a repeated parameter", async ({
  page,
}) => {
  await page.goto("/en/examples/components?framework=react&framework=react");
  await page.getByRole("button", { name: "Grid view" }).click();
  await expect(
    page.getByText("/examples/components?framework=react&view=grid"),
  ).toBeVisible();
});

for (const view of ["list", "grid"]) {
  test(`issue dates in the ${view} view survive a wrong browser clock`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.clock.setFixedTime(Date.now() + 60 * 24 * 60 * 60 * 1000);
    await page.goto(`/en/examples/issues?view=${view}`);
    await page.waitForLoadState("networkidle");
    expect(errors).toEqual([]);
  });
}
