import { test, expect } from "@playwright/test";

const path = "/bits-y-bytes";

function controls(page) {
  return {
    size: page.getByRole("textbox", { name: "Cantidad" }),
    speed: page.getByRole("textbox", { name: "Velocidad" }),
    result: page.getByRole("status", { name: "Resultado exacto" }),
    time: page.getByRole("status", { name: "Tiempo teórico" }),
  };
}

test("the worked example and comparison table are readable without scripts", async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false });
  try {
    await page.goto(path);
    const { result, time } = controls(page);
    await expect(result).toHaveText("1000 MB");
    await expect(time).toHaveText("1 min 20 s");
    const table = page.getByRole("table", { name: "¿Qué cambia entre kB y KiB?" });
    await expect(table.getByRole("row")).toHaveCount(5);
    await expect(table).toContainText("1 KiB = 1 024 B");
    await expect(table).toContainText("1 TiB = 1 099 511 627 776 B");
    await expect(page.locator("main a[href='/herramientas']")).toBeVisible();
  } finally {
    await page.close();
  }
});

test("changing Mbps to MB/s and loading examples updates both calculations", async ({ page }) => {
  await page.goto(path);
  const { size, speed, result, time } = controls(page);
  await expect(size).toBeEditable();
  await page.getByRole("combobox", { name: "Unidad", exact: true }).click();
  await page.getByRole("option", { name: "MB/s", exact: true }).click();
  await expect(time).toHaveText("10 s");
  await page.getByRole("button", { name: "1 kB a KiB" }).click();
  await expect(result).toHaveText("0.9765625 KiB");
  await expect(time).toHaveText("< 0.001 s");
  await size.fill("1,5");
  await expect(result).toHaveText("1.46484375 KiB");
  await speed.fill("0");
  await expect(speed).toHaveAttribute("aria-invalid", "true");
  await expect(time).toHaveText("—");
  await expect(result).toHaveText("1.46484375 KiB");
  await speed.fill("1");
  await expect(time).toContainText("0.002 s");
  await expect(time).toContainText("Redondeado al milisegundo");
  await size.fill("-2");
  await expect(size).toHaveAttribute("aria-invalid", "true");
  await expect(result).toHaveText("—");
  await expect(time).toHaveText("—");
  await page.getByRole("button", { name: "8 b a B" }).click();
  await expect(result).toHaveText("1 B");
});

test("keyboard unit selection and long exact results fit at 320 px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto(path);
  const { size, result } = controls(page);
  await expect(size).toBeEditable();
  const target = page.getByRole("combobox", { name: "Destino" });
  await target.press("Enter");
  await expect(page.getByRole("option", { name: "MB", exact: true })).toBeFocused();
  await page.keyboard.press("Home");
  await expect(page.getByRole("option", { name: "b (bit)", exact: true })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(result).toHaveText("8000000000 b");
  await target.press("Space");
  await expect(page.getByRole("listbox")).toBeVisible();
  await page.keyboard.press("End");
  await page.keyboard.press("Escape");
  await expect(target).toBeFocused();
  const digits = "9".repeat(80);
  await size.fill(digits);
  await expect(result).toHaveText(`${BigInt(digits) * BigInt(8000000000)} b`);
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
    )
    .toBeLessThanOrEqual(1);
});
