import { expect, type Page, test } from "@playwright/test";

function bulkBar(page: Page) {
  return page.getByRole("region", { name: "Bulk actions" });
}

async function selectFirstTwo(page: Page) {
  await page.getByRole("checkbox", { name: /^Select issue #201:/ }).click();
  await page.getByRole("checkbox", { name: /^Select issue #200:/ }).click();
  await expect(bulkBar(page).getByText("2 selected")).toBeVisible();
}

test("demo bulk update changes the visible rows only", async ({ page }) => {
  await page.goto("/en/examples/issues");
  await selectFirstTwo(page);
  await bulkBar(page).getByRole("button", { name: "Close issues" }).click();
  await expect(
    page.getByText("Updated status for 2 issues (demo only — not saved)."),
  ).toBeVisible();
  await expect(page.getByRole("row", { name: /#?201/ })).toContainText(
    "Closed",
  );

  await page.reload();
  await expect(page.getByRole("row", { name: /#?201/ })).toContainText("Open");
});

test("failed bulk update preserves the selection", async ({ page }) => {
  await page.goto("/en/examples/issues?bulkDemoState=error");
  await selectFirstTwo(page);
  await bulkBar(page).getByRole("button", { name: "Close issues" }).click();
  await expect(
    page.getByText("Couldn't update the selected issues."),
  ).toBeVisible();
  await expect(bulkBar(page).getByText("2 selected")).toBeVisible();
});
