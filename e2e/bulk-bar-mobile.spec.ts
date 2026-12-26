import { expect, test } from "@playwright/test";

for (const width of [320, 375]) {
  test(`Turkish bulk actions fit a ${width}px phone`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/tr/examples/issues");
    await page.getByRole("checkbox").first().click();

    const bar = page.locator("[data-selection-toolbar]");
    await expect(bar).toBeVisible();
    for (const button of await bar.getByRole("button").all()) {
      await expect(button).toBeInViewport({ ratio: 1 });
    }

    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const barTop = (await bar.boundingBox())?.y ?? 0;
    const lastPage = await page
      .getByRole("navigation", { name: "Sayfalama" })
      .boundingBox();
    expect((lastPage?.y ?? 0) + (lastPage?.height ?? 0)).toBeLessThanOrEqual(
      barTop,
    );
  });
}
