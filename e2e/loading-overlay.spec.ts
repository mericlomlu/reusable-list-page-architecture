import { expect, type Page, test } from "@playwright/test";

const overlay = (page: Page) => page.locator("[data-loading-overlay]");
const inert = (page: Page) => page.locator("[inert]");

/** Holds the list's data back while its loading page is already shown. */
async function delayPageData(page: Page, delayMs: number) {
  await page.route("**/examples/**", async (route) => {
    const headers = route.request().headers();
    if (headers.rsc && !headers["next-router-prefetch"]) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
    await route.continue();
  });
}

/** Records whether the overlay or `inert` ever appeared, however briefly. */
async function watchForOverlay(page: Page) {
  await page.evaluate(() => {
    const seen = { overlay: false, inert: false };
    Object.assign(window, { seen });
    new MutationObserver(() => {
      seen.overlay ||= !!document.querySelector("[data-loading-overlay]");
      seen.inert ||= !!document.querySelector("[inert]");
    }).observe(document.documentElement, {
      attributes: true,
      childList: true,
      subtree: true,
    });
  });
  return () => page.evaluate(() => Reflect.get(window, "seen"));
}

async function openFromOverview(page: Page) {
  await page.goto("/en");
  await page.waitForLoadState("networkidle");
  const link = page
    .getByRole("navigation", { name: "Examples" })
    .getByRole("link", { name: /Issues/ });
  return link;
}

test("the overlay blocks the page while a list opens", async ({ page }) => {
  const link = await openFromOverview(page);
  await delayPageData(page, 2500);
  await link.focus();
  await page.keyboard.press("Enter");

  await expect(overlay(page)).toBeVisible();
  await expect(overlay(page)).toContainText("Loading issues");
  await expect(overlay(page)).toContainText("/examples/issues");
  await expect(inert(page)).toHaveCount(1);

  const target = await page
    .locator("aside a", { hasText: "Templates" })
    .boundingBox();
  await page.mouse.click((target?.x ?? 0) + 5, (target?.y ?? 0) + 5);
  for (const key of ["Tab", "Tab", "Shift+Tab"]) {
    await page.keyboard.press(key);
    expect(
      await page.evaluate(
        () => document.activeElement?.closest("#app-root") === null,
      ),
    ).toBe(true);
  }
  await expect(overlay(page)).toBeVisible();

  await expect(page.getByText("Showing 1–8 of 26 issues")).toBeVisible();
  await expect(page).toHaveURL(/\/en\/examples\/issues$/);
  await expect(overlay(page)).toHaveCount(0);
  await expect(inert(page)).toHaveCount(0);
});

test("focus returns to the link that opened the list", async ({ page }) => {
  const link = await openFromOverview(page);
  await delayPageData(page, 1200);
  await link.focus();
  await page.keyboard.press("Enter");
  await expect(overlay(page)).toBeVisible();
  await expect(overlay(page)).toHaveCount(0);
  await expect(link).toBeFocused();
});

test("a fast load never shows the overlay or leaves inert", async ({
  page,
}) => {
  await page.clock.install();
  const link = await openFromOverview(page);
  const seen = await watchForOverlay(page);
  let finishLoading = () => {};
  const loaded = new Promise<void>((resolve) => {
    finishLoading = resolve;
  });
  await page.route("**/examples/**", async (route) => {
    const headers = route.request().headers();
    if (headers.rsc && !headers["next-router-prefetch"]) await loaded;
    await route.continue();
  });

  // The page's clock stands still, so a slow machine can't reach the delay.
  await page.clock.pauseAt(Date.now() + 60_000);
  await link.click();
  await expect(page.locator("body > output")).toBeAttached();
  await page.clock.runFor(150);
  finishLoading();
  // React keeps a loading page up for 300 ms, however fast the data is.
  await page.clock.runFor(200);
  await expect(page.getByText("Showing 1–8 of 26 issues")).toBeVisible();
  await page.clock.runFor(1000);
  expect(await seen()).toEqual({ overlay: false, inert: false });
});

test("leaving while a list opens removes the overlay", async ({ page }) => {
  const link = await openFromOverview(page);
  await delayPageData(page, 3000);
  await link.click();
  await expect(overlay(page)).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/en$/);
  await expect(overlay(page)).toHaveCount(0);
  await expect(inert(page)).toHaveCount(0);
});

test("opening a list from the phone menu leaves nothing inert", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/en");
  // The loading page comes with the prefetch, so delays start after it.
  const prefetch = page.waitForEvent("requestfinished", (request) => {
    const headers = request.headers();
    return (
      request.url().includes("/en/examples/issues") &&
      Boolean(headers["next-router-prefetch"]) &&
      !headers["next-router-segment-prefetch"]
    );
  });
  await page.getByRole("button", { name: "Open navigation" }).click();
  await prefetch;
  await delayPageData(page, 1500);
  await page
    .getByRole("dialog")
    .getByRole("link", { name: /Issues/ })
    .click();
  await expect(overlay(page)).toBeVisible();
  await expect(overlay(page)).toHaveCount(0);
  await expect(inert(page)).toHaveCount(0);
  await page.getByRole("button", { name: "Open navigation" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("a menu opened before the overlay shows stays below it", async ({
  page,
}) => {
  await openFromOverview(page);
  await page.setViewportSize({ width: 375, height: 812 });
  await delayPageData(page, 3000);
  // Both clicks have to land before the overlay's delay ends.
  await page.evaluate(async () => {
    const click = (selector: string) =>
      document.querySelector<HTMLElement>(selector)?.click();
    click('a[href="/en/examples/issues"]');
    while (!document.querySelector("body > output")) {
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
    click('[data-slot="sheet-trigger"]');
  });
  await expect(overlay(page)).toBeVisible();
  const menu = page.getByRole("dialog");
  await expect(menu).toBeVisible();
  const isCovered = await menu.evaluate((element) => {
    const { left, top } = element.getBoundingClientRect();
    return Boolean(
      document
        .elementFromPoint(left + 100, top + 100)
        ?.closest("[data-loading-overlay]"),
    );
  });
  expect(isCovered).toBe(true);
});

test("list changes never show the overlay", async ({ page }) => {
  await page.goto("/en/examples/issues");
  await page.waitForLoadState("networkidle");
  await delayPageData(page, 600);
  const seen = await watchForOverlay(page);
  const param = (key: string) => () =>
    new URL(page.url()).searchParams.get(key);

  await page.getByRole("link", { name: "Next page" }).click();
  await expect.poll(param("page")).toBe("2");
  await page.getByRole("button", { name: "Grid view" }).click();
  await expect.poll(param("view")).toBe("grid");
  await page.getByRole("button", { name: /^Sort:/ }).click();
  await page.getByRole("menuitemradio", { name: "Created" }).click();
  await expect.poll(param("sort")).toBe("created");
  await page.keyboard.press("Escape");
  await page
    .getByRole("navigation", { name: "Issue status" })
    .getByRole("link", { name: "Open" })
    .click();
  await expect.poll(param("status")).toBe("open");
  await page.getByRole("button", { name: /^Priority/ }).click();
  await page.getByRole("menuitemradio", { name: "High" }).click();
  await expect.poll(param("priority")).toBe("high");
  await page.keyboard.press("Escape");
  await page.getByRole("searchbox", { name: "Search issues" }).fill("the");
  await expect.poll(param("search")).toBe("the");

  expect(await seen()).toMatchObject({ overlay: false });
  await expect(inert(page)).toHaveCount(0);
});
