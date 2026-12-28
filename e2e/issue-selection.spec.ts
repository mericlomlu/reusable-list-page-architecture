import { readFile } from "node:fs/promises";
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

test("downloads the selected issues as they appear on screen", async ({
  page,
}) => {
  await page.goto("/en/examples/issues");
  await expect(page.getByText("Status changes are a demo")).toBeHidden();
  await selectFirstTwo(page);
  await expect(page.getByText("Status changes are a demo")).toBeVisible();
  await bulkBar(page).getByRole("button", { name: "Close issues" }).click();
  await expect(bulkBar(page)).toBeHidden();
  await selectFirstTwo(page);

  // Next.js may still be prefetching links, so only API calls count.
  const apiRequests: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname.startsWith("/api/")) {
      apiRequests.push(request.url());
    }
  });
  const downloadPromise = page.waitForEvent("download");
  await bulkBar(page).getByRole("button", { name: "Download JSON" }).click();
  const download = await downloadPromise;

  expect(download.suggestedFilename()).toBe("issues.json");
  const issues = JSON.parse(await readFile(await download.path(), "utf8"));
  expect(issues).toHaveLength(2);
  expect(issues[0]).toEqual({
    id: "issue-201",
    number: 201,
    title: "Pagination controls jump to page 1 after a filter change",
    status: "closed",
    priority: "high",
    label: "bug",
    assignee: { id: "nora-vance", name: "Nora Vance", initials: "NV" },
    createdAt: "2026-08-29",
    updatedAt: "2026-08-31",
  });
  expect(issues[1].id).toBe("issue-200");
  expect(apiRequests).toEqual([]);
});

test("the bulk endpoint accepts one page of ids and a known status", async ({
  request,
}) => {
  const post = (data: object) => request.post("/api/issues/bulk", { data });
  const page = Array.from({ length: 8 }, (_, index) => `issue-${index}`);

  const accepted = await post({ ids: page, status: "closed" });
  expect(accepted.status()).toBe(200);
  expect(await accepted.json()).toEqual({ updatedIds: page });

  for (const invalid of [
    { ids: [...page, "issue-9"], status: "closed" },
    { ids: [""], status: "closed" },
    { ids: ["issue-1", 3], status: "closed" },
    { ids: ["issue-1"], status: "unknown" },
    {},
  ]) {
    const rejected = await post(invalid);
    expect(rejected.status(), JSON.stringify(invalid)).toBe(400);
    expect(await rejected.json()).toEqual({ code: "invalid_request" });
  }
});
