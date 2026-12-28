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

    test("simulated empty state", async ({ page }) => {
      await page.goto(`/en/examples/${name}?demoState=empty`);
      await expect(
        page.getByText(
          name === "packages" ? "No packages tracked yet" : `No ${name} yet`,
        ),
      ).toBeVisible();
    });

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
