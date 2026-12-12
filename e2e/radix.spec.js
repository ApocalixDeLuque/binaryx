import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text) => {
          window.copied = text;
        },
      },
    });
  });
  await page.goto("/bases-2-36");
});

async function choose(page, name, value) {
  await page.getByRole("combobox", { name }).click();
  await page.getByRole("option", { name: value, exact: true }).click();
}

test("a repeating result can be copied and swapped without approximation", async ({ page }) => {
  const input = page.getByRole("textbox", { name: "Entrada" });
  const output = page.locator("main output[for]");
  await expect(input).toHaveValue("102");
  await expect(output).toHaveText("11");
  await input.fill("-0.1");
  await expect(output).toHaveText("-0.(3)");
  await expect(page.getByText("Periódico exacto", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Copiar resultado" }).click();
  await expect.poll(() => page.evaluate(() => window.copied)).toBe("-0.(3)");
  await page.getByRole("button", { name: "Intercambiar bases" }).press("Enter");
  await expect(input).toHaveValue("-0.(3)");
  await expect(output).toHaveText("-0.1");
  await expect(page.getByRole("combobox", { name: "Base de entrada" })).toHaveText("Base 10");
  await page.getByRole("button", { name: "Limpiar entrada" }).click();
  await expect(input).toBeFocused();
  await expect(output).toHaveText("—");
  await expect(page.getByRole("button", { name: "Copiar resultado" })).toBeDisabled();
});

test("rounded and truncated values are labeled and never silently swapped", async ({ page }) => {
  const output = page.locator("main output[for]");
  await page.getByRole("textbox", { name: "Entrada" }).fill("0.2");
  await choose(page, "Máximo de cifras fraccionarias", "2");
  await choose(page, "Fracciones", "Redondear");
  await expect(output).toHaveText("0.67");
  await expect(page.locator("main")).toContainText("Redondeado · El valor exacto es periódico");
  await expect(page.getByRole("button", { name: "Intercambiar bases" })).toBeDisabled();
  await choose(page, "Fracciones", "Truncar");
  await expect(output).toHaveText("0.66");
  await expect(page.locator("main")).toContainText("Truncado · El valor exacto es periódico");
  await choose(page, "Fracciones", "Mostrar período");
  await expect(output).toHaveText("0.(6)");
});

test("mixed batches keep row numbers and only copy valid values", async ({ page }) => {
  const input = page.getByRole("textbox", { name: "Entrada" });
  const rows = page.getByRole("list", { name: "Resultados por línea" }).getByRole("listitem");
  const copyAll = page.getByRole("button", { name: "Copiar lista" });
  await input.fill("102\n3\n\n-0.1\n");
  await expect(input).toHaveAttribute("aria-invalid", "true");
  await expect(rows).toHaveCount(4);
  await expect(rows.nth(1)).toContainText("«3» no es un dígito de la base 3");
  await expect(rows.nth(2)).toContainText("Falta un número.");
  await expect(copyAll).toBeDisabled();
  await page.getByRole("button", { name: "Copiar línea 4" }).click();
  await expect.poll(() => page.evaluate(() => window.copied)).toBe("-0.(3)");
  await input.fill("102\n10\n-0.1\n");
  await expect(input).toHaveAttribute("aria-invalid", "false");
  await copyAll.click();
  await expect.poll(() => page.evaluate(() => window.copied)).toBe("11\n3\n-0.(3)");
  await page.getByRole("button", { name: "Intercambiar bases" }).click();
  await expect(input).toHaveValue("11\n3\n-0.(3)");
  await expect(rows.last()).toContainText("-0.1");
  await input.fill("1\n".repeat(101));
  await expect(page.locator("main").getByRole("alert")).toContainText("Máximo 100 líneas");
  await expect(rows).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Copiar resultado" })).toBeDisabled();
});

test("keyboard reaches both base limits and long numbers fit at 320 px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  const from = page.getByRole("combobox", { name: "Base de entrada" });
  await from.press("Enter");
  await expect(page.getByRole("option", { name: "Base 3", exact: true })).toBeFocused();
  await page.keyboard.press("End");
  await expect(page.getByRole("option", { name: "Base 36" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(from).toHaveText("Base 36");
  await choose(page, "Base de salida", "Base 2");
  const input = page.getByRole("textbox", { name: "Entrada" });
  await input.fill("z".repeat(512));
  const expected = (BigInt(36) ** BigInt(512) - BigInt(1)).toString(2);
  await expect(page.locator("main output[for]")).toHaveText(expected);
  await expect(page.getByRole("button", { name: "Intercambiar bases" })).toBeDisabled();
  await input.fill("z".repeat(512) + "\n1");
  await expect(page.getByRole("list", { name: "Resultados por línea" })).toContainText(expected);
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
    )
    .toBeLessThanOrEqual(1);
});

test("the server-rendered sample is protected until scripts are ready", async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL });
  try {
    await page.goto("/bases-2-36");
    await expect(page.locator("#radix-input")).not.toBeEditable();
    await expect(page.locator("#radix-output")).toHaveText("11");
  } finally {
    await page.close();
  }
});
