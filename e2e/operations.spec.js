import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (value) => {
          window.copied = value;
        },
      },
    });
  });
});

async function exportItem(page, name) {
  await page.evaluate(() => {
    window.copied = null;
  });
  await page.getByRole("button", { name: "Exportar" }).click();
  await page.getByRole("menuitem", { name }).click();
  await expect.poll(() => page.evaluate(() => window.copied)).toBeTruthy();
  return page.evaluate(() => window.copied);
}

async function checkResult(page, value) {
  await page.evaluate(() => {
    window.copied = null;
  });
  await page.getByRole("button", { name: "Copiar resultado decimal" }).click();
  await expect.poll(() => page.evaluate(() => window.copied)).toBe(value);
}

test("signed Booth result is the same on screen, in every export and in a fresh link", async ({
  page,
}) => {
  await page.goto("/operaciones");
  await page.getByRole("textbox", { name: "Operando A" }).fill("-18");
  await page.getByRole("textbox", { name: "Operando B" }).fill("54");
  await page.getByRole("button", { name: "Multiplicación" }).click();
  await expect(page.locator("main")).toContainText(/[-−]972/);
  await checkResult(page, "-972");
  const word = (65536 - 972).toString(2);
  const json = JSON.parse(await exportItem(page, "Copiar JSON"));
  expect(json.result.resultDecimal).toBe(-972);
  expect(json.result.result).toBe(word);
  expect(json.result.steps).toHaveLength(8);
  expect(await exportItem(page, "Copiar tabla CSV")).toContain('"Resultado (decimal)","-972"');
  expect(await exportItem(page, "Copiar solo binarios")).toContain(word);
  expect(await exportItem(page, "Copiar resumen")).toContain("-972");
  const url = await exportItem(page, "Copiar enlace");
  await page.goto("/");
  await page.goto(url);
  await expect(page.getByRole("textbox", { name: "Operando A" })).toHaveValue("-18");
  await checkResult(page, "-972");
});

test("invalid, empty or differently encoded operands invalidate dependent results", async ({
  page,
}) => {
  await page.goto("/operaciones");
  const a = page.getByRole("textbox", { name: "Operando A" });
  const b = page.getByRole("textbox", { name: "Operando B" });
  const exportButton = page.getByRole("button", { name: "Exportar" });
  await a.fill("-128");
  await b.fill("-1");
  await checkResult(page, "127");
  const sum = JSON.parse(await exportItem(page, "Copiar JSON"));
  expect(sum.result.flags.V).toBe(true);
  for (const value of ["128", "1.5", "1abc", "3.4.5", ""]) {
    await a.fill(value);
    await expect(exportButton).toBeDisabled();
    if (value) await expect(a).toHaveAttribute("aria-invalid", "true");
  }
  await a.fill("6");
  await checkResult(page, "5");
  await page.getByRole("combobox", { name: "Representación del operando A" }).click();
  await page.getByRole("option", { name: "Binario A1" }).click();
  await expect(a).toHaveValue("");
  await expect(exportButton).toBeDisabled();
  await a.fill("11111110");
  await checkResult(page, "-2");
  await page.getByRole("button", { name: "Limpiar operandos" }).click();
  await expect(a).toHaveValue("");
  await expect(b).toHaveValue("");
  await expect(exportButton).toBeDisabled();
});

test("a custom format applies the correct scale, rounding and saturation", async ({ page }) => {
  await page.goto("/operaciones?a=-0.5&b=0.1875&op=mul&format=4.4");
  const a = page.getByRole("textbox", { name: "Operando A" });
  const b = page.getByRole("textbox", { name: "Operando B" });
  await expect(a).toHaveValue("-0.5");
  await checkResult(page, "-0.0625");
  await page.getByRole("combobox", { name: "Redondeo del producto" }).click();
  await page.getByRole("option", { name: "Empates lejos de cero" }).click();
  await checkResult(page, "-0.125");
  await a.fill("4");
  await b.fill("4");
  await checkResult(page, "7.9375");
  const json = JSON.parse(await exportItem(page, "Copiar JSON"));
  expect(json.result.saturated).toBe(true);
  expect(json.roundingMode).toBe("half-away");
  await page.getByRole("button", { name: /Formato 4.4/ }).click();
  await page.getByLabel("Bits enteros").fill("33");
  await expect(page.getByRole("button", { name: "Aplicar formato" })).toBeDisabled();
  await page.getByLabel("Bits enteros").fill("12");
  await page.getByLabel("Bits fraccionales").fill("0");
  await page.getByRole("button", { name: "Aplicar formato" }).click();
  await expect(a).toHaveValue("");
  await expect(b).toHaveValue("");
  await a.fill("-2048");
  await b.fill("2");
  await checkResult(page, "-4096");
});

test("32-bit products survive export without losing digits", async ({ page }) => {
  await page.goto("/operaciones?a=2147483647&b=2147483647&op=mul&format=32.0");
  await expect(page.getByRole("textbox", { name: "Operando A" })).toHaveValue("2147483647");
  await checkResult(page, "4611686014132420609");
  const json = JSON.parse(await exportItem(page, "Copiar JSON"));
  expect(json.result.resultDecimal).toBe("4611686014132420609");
  expect(json.result.result).toHaveLength(64);
  expect(json.result.steps).toHaveLength(32);
});

test("invalid configuration-only links offer recovery and no fabricated result", async ({
  page,
}) => {
  await page.goto("/operaciones?format=32.1");
  await expect(page.locator("main").getByRole("alert")).toContainText("configuración inválida");
  await expect(page.getByRole("textbox", { name: "Operando A" })).toHaveValue("");
  await expect(page.getByRole("button", { name: "Exportar" })).toBeDisabled();
  await page.getByRole("textbox", { name: "Operando A" }).fill("5");
  await page.getByRole("textbox", { name: "Operando B" }).fill("2");
  await checkResult(page, "7");
});
