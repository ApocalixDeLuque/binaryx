import { expect, test } from "@playwright/test";
import axe from "axe-core";

function fields(page) {
  const main = page.getByRole("main");
  return {
    decimal: main.getByRole("textbox", { name: "Decimal", exact: true }),
    hex: main.getByRole("textbox", { name: "Hexadecimal", exact: true }),
    bits: main.getByRole("textbox", { name: "Bits", exact: true }),
    stored: main.getByRole("region", { name: "Valor almacenado" }),
    double: main.getByRole("button", { name: /Doble.*64 bits/ }),
  };
}

test("the IEEE 754 example and field breakdown are readable without JavaScript", async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false });
  try {
    await page.goto("/ieee-754");
    const { decimal, hex, bits, stored } = fields(page);
    await expect(page.locator("main h1")).toHaveText("Conversor IEEE 754");
    await expect(page.locator('main a[href="/herramientas"]')).toBeVisible();
    await expect(decimal).toHaveValue("-13.25");
    await expect(hex).toHaveValue("C1540000");
    await expect(bits).toHaveValue("11000001010101000000000000000000");
    await expect(stored.locator("dd")).toHaveText(["1", "10000010", "10101000000000000000000"]);
    await expect(stored).toContainText("130 − 127 = 3");
    await expect(page.getByRole("heading", { name: /Cómo se guarda −13.25/ })).toBeVisible();
  } finally {
    await page.close();
  }
});

test("edits decimal, bits and hex without losing input precision or NaN payloads", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (value) => {
          if (window.denyCopy) throw new Error("denied");
          window.copied = value;
        },
      },
    });
  });
  await page.goto("/ieee-754");
  const { decimal, hex, bits, stored, double } = fields(page);
  await decimal.fill("0,1");
  await expect(hex).toHaveValue("3DCCCCCD");
  await expect(stored).toContainText("0.100000001490116119384765625");
  await expect(stored).toContainText("Redondeo");
  await double.click();
  await expect(decimal).toHaveValue("0,1");
  await expect(hex).toHaveValue("3FB999999999999A");
  await expect(stored).toContainText("0.1000000000000000055511151231257827021181583404541015625");
  await bits.fill("1" + "0".repeat(63));
  await expect(decimal).toHaveValue("-0");
  await expect(hex).toHaveValue("8000000000000000");
  await expect(stored).toContainText("cero negativo");
  await hex.fill("0xFFF0 0000 0000 0000");
  await expect(decimal).toHaveValue("-Infinity");
  await expect(stored).toContainText("Infinito");
  await hex.fill("FFF0000000000001");
  await expect(decimal).toHaveValue("NaN");
  const nanBits = "1".repeat(12) + "0".repeat(51) + "1";
  await expect(bits).toHaveValue(nanBits);
  const copy = page.getByRole("button", { name: "Copiar bits" });
  await copy.click();
  await expect.poll(() => page.evaluate(() => window.copied)).toBe(nanBits);
  await page.evaluate(() => {
    window.denyCopy = true;
  });
  await copy.click();
  await expect(page.getByText(/No se pudo copiar/)).toBeVisible();
  await hex.fill("0x7F");
  await expect(hex).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("main [role=alert]")).toContainText("16 dígitos");
  await expect(bits).toHaveValue("");
  await expect(stored).toHaveCount(0);
  await expect(copy).toBeDisabled();
  await page.getByRole("button", { name: "−0", exact: true }).click();
  await expect(hex).toHaveValue("8000000000000000");
});

test("the smallest double and its exact digits fit at 320px with accessible controls", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/ieee-754");
  const { hex, stored, double } = fields(page);
  await double.click();
  await page.getByRole("button", { name: "Subnormal", exact: true }).click();
  await expect(hex).toHaveValue("0000000000000001");
  await expect(stored).toContainText("1 − 1023 = -1022");
  await stored.getByRole("button", { name: "Ver decimal exacto" }).press("Enter");
  await expect(stored.getByText(/^0\.0{323}494065/)).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
    )
    .toBeLessThanOrEqual(1);
  await page.addScriptTag({ content: axe.source });
  const violations = await page.evaluate(async () => {
    const report = await window.axe.run({
      runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
    });
    return report.violations.map(({ id, nodes }) => [id, nodes.map((node) => node.target)]);
  });
  expect(violations).toEqual([]);
});
