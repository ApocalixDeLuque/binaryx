import { expect, test } from "@playwright/test";
import axe from "axe-core";

const path = "/operaciones-bit-a-bit";

async function select(page, name, option) {
  await page.getByRole("combobox", { name, exact: true }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
}

function answer(page) {
  return page.getByRole("region", { name: "Resultado" }).locator("dd");
}

test("the mask, aligned columns and truth table work without JavaScript", async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false });
  try {
    await page.goto(path);
    await expect(page.locator("main h1")).toHaveText("Operaciones bit a bit");
    await expect(page.locator('main a[href="/herramientas"]')).toBeVisible();
    await expect(answer(page)).toHaveText(["0000 1101", "13", "13", "0x0D"]);
    const grid = page.getByRole("table", { name: "Bits del 7 al 0" });
    const rows = await grid
      .locator("tbody tr")
      .evaluateAll((items) =>
        items.map((row) =>
          Array.from(row.querySelectorAll("td"), (cell) => cell.textContent).join(""),
        ),
      );
    expect(rows).toEqual(["10101101", "00001111", "00001101"]);
    const table = page.getByRole("table", { name: "Tabla de verdad" });
    await expect(table.locator("tbody tr")).toHaveCount(4);
    await expect(table.locator("tbody tr").last().locator("td")).toHaveText([
      "1",
      "1",
      "1",
      "1",
      "0",
      "0",
    ]);
  } finally {
    await page.close();
  }
});

test("mixed bases preserve bits, copy exact results and clear stale answers", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (value) => {
          window.copied = value;
        },
      },
    });
  });
  await page.goto(path);
  const first = page.getByRole("textbox", { name: "Operando A" });
  const second = page.getByRole("textbox", { name: "Operando B" });
  const copy = page.getByRole("button", { name: "Copiar resultado" });
  await expect(first).toBeEditable();
  await select(page, "Base del operando A", "Hexadecimal");
  await expect(first).toHaveValue("AD");
  await select(page, "Base del operando B", "Binario");
  await expect(second).toHaveValue("00001111");
  await first.fill("0x81");
  await second.fill("11");
  await select(page, "Operación", "XOR");
  await expect(answer(page)).toHaveText(["1000 0010", "130", "-126", "0x82"]);
  await copy.click();
  await expect.poll(() => page.evaluate(() => window.copied)).toBe("10000010");
  await second.fill("102");
  await expect(second).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("main").getByRole("alert")).toContainText("0 y 1");
  await expect(answer(page)).toHaveCount(0);
  await expect(copy).toBeDisabled();
  await select(page, "Operación", "NOT");
  await expect(second).toHaveCount(0);
  await expect(answer(page)).toHaveText(["0111 1110", "126", "126", "0x7E"]);
  await page.getByRole("button", { name: "Limpiar operandos" }).click();
  await expect(first).toHaveValue("");
  await expect(copy).toBeDisabled();
  await page.getByRole("button", { name: "Ejemplo de máscara" }).click();
  await expect(answer(page)).toHaveText(["0000 1101", "13", "13", "0x0D"]);
});

test("right shifts differ on a negative word, rotations wrap and invalid counts block output", async ({
  page,
}) => {
  await page.goto(path);
  await page.getByRole("textbox", { name: "Operando A" }).fill("-127");
  await select(page, "Operación", "Derecha lógica");
  await expect(answer(page)).toHaveText(["0100 0000", "64", "64", "0x40"]);
  await select(page, "Operación", "Derecha aritmética");
  await expect(answer(page)).toHaveText(["1100 0000", "192", "-64", "0xC0"]);
  const count = page.getByRole("textbox", { name: "Posiciones en decimal" });
  await count.fill("-1");
  await expect(count).toHaveAttribute("aria-invalid", "true");
  await expect(answer(page)).toHaveCount(0);
  await count.fill("9");
  await select(page, "Operación", "Rotar a la izquierda");
  await expect(answer(page)).toHaveText(["0000 0011", "3", "3", "0x03"]);
  await page.getByRole("button", { name: "4 bits", exact: true }).click();
  await expect(answer(page)).toHaveCount(0);
  await expect(page.locator("main").getByRole("alert")).toContainText("de -8 a 15");
});

test("a full 64-bit result fits at 320px with accessible controls", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto(path);
  const first = page.getByRole("textbox", { name: "Operando A" });
  await expect(first).toBeEditable();
  await page.getByRole("button", { name: "64 bits", exact: true }).click();
  await first.fill("18446744073709551615");
  await select(page, "Operación", "OR");
  await expect(answer(page)).toHaveText([
    Array(16).fill("1111").join(" "),
    "18446744073709551615",
    "-1",
    "0xFFFFFFFFFFFFFFFF",
  ]);
  await page.evaluate(() => document.fonts.ready);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
  ).toBeLessThanOrEqual(1);
  await page.addScriptTag({ content: axe.source });
  const violations = await page.evaluate(async () => {
    const audit = await window.axe.run(document.querySelector("main"), {
      runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
    });
    return audit.violations.map(({ id, nodes }) => [id, nodes.map((node) => node.target)]);
  });
  expect(violations).toEqual([]);
});
