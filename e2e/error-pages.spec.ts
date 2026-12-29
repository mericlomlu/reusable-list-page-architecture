import { expect, test } from "@playwright/test";

const NOT_FOUND_PAGES = [
  { path: "/en/unknown", lang: "en", title: "This page doesn't exist" },
  { path: "/tr/unknown/deep", lang: "tr", title: "Böyle bir sayfa yok" },
  { path: "/unknown.html", lang: "en", title: "This page doesn't exist" },
  {
    path: "/unknown.html/reference/templates",
    lang: "en",
    title: "This page doesn't exist",
  },
  { path: "/api/unknown", lang: "en", title: "This page doesn't exist" },
];

for (const { path, lang, title } of NOT_FOUND_PAGES) {
  test(`${path} is a translated 404 that stays out of search results`, async ({
    page,
  }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { level: 1, name: title }),
    ).toBeVisible();
    await expect(page).toHaveTitle(
      lang === "tr" ? /^Sayfa bulunamadı \|/ : /^Page not found \|/,
    );
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      "noindex",
    );
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
    await expect(page.locator('link[rel="alternate"]')).toHaveCount(0);
  });
}

test("the Turkish 404 leads back to the Turkish overview", async ({ page }) => {
  await page.goto("/tr/unknown");
  await page.getByRole("link", { name: "Genel bakışa git" }).click();
  await expect(page).toHaveURL(/\/tr$/);
});

test("a failed list request answers with JSON", async ({ request }) => {
  const response = await request.get("/api/issues?demoState=error");
  expect(response.status()).toBe(500);
  expect(await response.json()).toEqual({ error: "Failed to load issues." });
});

test("a listed page advertises its languages only in the document", async ({
  page,
}) => {
  const response = await page.goto("/en/reference/templates");
  expect(response?.status()).toBe(200);
  expect(response?.headers().link ?? "").not.toContain("hreflang");
  await expect(page.locator('link[hreflang="x-default"]')).toHaveAttribute(
    "href",
    /\/en\/reference\/templates$/,
  );
});

test("pages and API responses carry the security headers", async ({
  request,
}) => {
  for (const path of ["/en", "/api/issues?demoState=empty"]) {
    const headers = (await request.get(path)).headers();
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["content-security-policy"]).toContain(
      "frame-ancestors 'none'",
    );
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["permissions-policy"]).toBe(
      "camera=(), microphone=(), geolocation=()",
    );
    expect(headers["x-powered-by"]).toBeUndefined();
  }
});

test("a mistyped address suggests the closest page", async ({ page }) => {
  await page.goto("/en/examples/isues");
  await expect(
    page.getByText("/examples/isues", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Closest match" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "All pages" })).toHaveCount(0);

  const mismatch = await page.getByText("isues", { exact: true }).boundingBox();
  const bracket = await page.locator("[data-mismatch-bracket]").boundingBox();
  expect(bracket?.x).toBeCloseTo(mismatch?.x ?? 0, 0);
  expect(bracket?.width).toBeCloseTo(mismatch?.width ?? 0, 0);

  await page.getByRole("link", { name: "Go to Issues" }).click();
  await expect(page).toHaveURL(/\/en\/examples\/issues$/);
});

test("a split segment is marked as a whole", async ({ page }) => {
  await page.goto("/en/examples/is/ues");
  const mismatch = await page
    .getByText("is/ues", { exact: true })
    .boundingBox();
  const bracket = await page.locator("[data-mismatch-bracket]").boundingBox();
  expect(bracket?.x).toBeCloseTo(mismatch?.x ?? 0, 0);
  expect(bracket?.width).toBeCloseTo(mismatch?.width ?? 0, 0);
});

for (const path of ["/en/changelog", "/changelog.html"]) {
  test(`${path} lists every page`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(path);
    const pages = page
      .getByRole("region", { name: "All pages" })
      .getByRole("link");
    await expect(pages).toHaveText([
      "Overview/",
      "Components/examples/components",
      "Issues/examples/issues",
      "Deployments/examples/deployments",
      "Packages/examples/packages",
      "Templates/reference/templates",
      "Building Blocks/reference/building-blocks",
      "Architecture/reference/architecture",
    ]);
    await expect(
      page.getByText(path.replace("/en", ""), { exact: true }),
    ).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test("an address is shown as text", async ({ page }) => {
  await page.goto("/en/%3Cimg%20src=x%3E");
  await expect(page.getByText("/<img src=x>", { exact: true })).toBeVisible();
  await expect(page.locator("main img")).toHaveCount(0);
});

test("a long address and its note stay inside a phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  for (const path of [
    "/tr/a/b/c/d/e/f/g/unknown",
    `/tr/${"unknown".repeat(20)}`,
  ]) {
    await page.goto(path);
    await expect(page.getByText("Bu adreste sayfa yok")).toBeInViewport({
      ratio: 1,
    });
  }
});

test("the English root 404 leaves Turkish pages in Turkish", async ({
  page,
}) => {
  await page.goto("/tr/examples/issues");
  await expect(
    page.getByRole("navigation", { name: "Örnekler" }),
  ).toBeVisible();
  await expect(page.getByRole("searchbox")).toHaveAccessibleName(/ara/i);
});
