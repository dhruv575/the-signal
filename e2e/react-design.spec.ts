// react-design D13-D16 / ui U30: no serious accessibility violations in either theme.
import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import { ROUTES } from "./routes";

test("D15/D16/U30 axe finds no serious or critical violations", async ({ page }) => {
  test.setTimeout(120_000); // eight routes x axe in WebKit
  for (const path of ROUTES) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    const serious = violations
      .filter((v) => v.impact === "serious" || v.impact === "critical")
      .map((v) => `${v.id}: ${v.nodes.length} (${v.nodes[0]?.target.join(" ")})`);
    expect(serious, path).toEqual([]);
  }
});
