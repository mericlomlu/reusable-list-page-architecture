import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page } from "@playwright/test";

export async function expectQuery(page: Page, query: string): Promise<void> {
  await expect(page).toHaveURL((url) => url.search === query);
}

/** Checks a state, reloads the URL and checks that the state came back. */
export async function expectRestored(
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

export function button(page: Page, name: string | RegExp): Locator {
  return page.getByRole("button", { name, exact: true });
}

export async function choose(
  page: Page,
  trigger: string | RegExp,
  option: string,
): Promise<void> {
  await button(page, trigger).click();
  await page.getByRole("menuitemradio", { name: option, exact: true }).click();
}

/** Moves focus with one key alone and checks that the focus can be seen. */
export async function tabTo(
  page: Page,
  target: Locator,
  key: "Tab" | "Shift+Tab" = "Tab",
): Promise<void> {
  for (let presses = 0; presses < 60; presses += 1) {
    await page.keyboard.press(key);
    if (await target.evaluate((node) => node === document.activeElement)) {
      return expectVisibleFocus(target);
    }
  }
  throw new Error(`${key} never reached the control.`);
}

/** The search field draws its outline on the box around the input. */
export async function expectVisibleFocus(target: Locator): Promise<void> {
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

export async function expectAccessible(
  page: Page,
  state: string,
): Promise<void> {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  const found = violations.flatMap(({ id, nodes }) =>
    nodes.map(({ html, failureSummary }) => ({ id, html, failureSummary })),
  );
  expect(found, state).toEqual([]);
}
