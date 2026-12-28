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
