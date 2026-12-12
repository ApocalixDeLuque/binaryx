import { test, expect } from "@playwright/test";

function controls(page) {
  const field = (name) => page.getByRole("textbox", { name, exact: true });
  const buttons = page.getByRole("button", { name: /^Bit con valor/ });
  const readWord = () =>
    buttons.evaluateAll((items) =>
      items.map((item) => (item.getAttribute("aria-pressed") === "true" ? "1" : "0")).join(""),
    );
  return {
    decimal: field("Decimal"),
    octal: field("Octal"),
    hex: field("Hexadecimal"),
    bits: buttons,
    readWord,
    copy: page.getByRole("button", { name: "Copiar bits" }),
    show: page.getByRole("link", { name: "Ver el cálculo" }),
  };
}

test("all three editable bases drive the same byte, copy and detailed calculation", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (v) => {
          window.copied = v;
        },
      },
    });
  });
  await page.goto("/");
  const { decimal, hex, octal, readWord, copy, show } = controls(page);
  await decimal.fill("255");
  await expect.poll(readWord).toBe("11111111");
  await expect(hex).toHaveValue("FF");
  await expect(octal).toHaveValue("377");
  await octal.fill("10");
  await expect(decimal).toHaveValue("8");
  await expect(hex).toHaveValue("08");
  await expect.poll(readWord).toBe("00001000");
  await hex.fill("a5");
  await expect(decimal).toHaveValue("165");
  await expect(octal).toHaveValue("245");
  await expect.poll(readWord).toBe("10100101");
  for (const [name, value] of [
    ["Copiar en decimal", "165"],
    ["Copiar en hexadecimal", "A5"],
    ["Copiar en octal", "245"],
  ]) {
    await page.getByRole("button", { name, exact: true }).click();
    await expect.poll(() => page.evaluate(() => window.copied)).toBe(value);
  }
  await copy.click();
  await expect.poll(() => page.evaluate(() => window.copied)).toBe("10100101");
  await show.click();
  await expect(page.getByRole("textbox", { name: "Entrada" })).toHaveValue("A5");
  await expect(page.getByRole("combobox", { name: "Base de entrada" })).toContainText(
    "Hexadecimal",
  );
  await expect(page.locator("main output[for]")).toHaveText("1010 0101");
});

test("invalid digits, an empty edit and values over 255 cannot leave old results", async ({
  page,
}) => {
  await page.goto("/");
  const { decimal, hex, octal, copy, show } = controls(page);
  for (const [input, invalid] of [
    [octal, "8"],
    [hex, "GG"],
    [decimal, "-1"],
    [decimal, "1.5"],
  ]) {
    await input.fill(invalid);
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await expect(page.locator("main").getByRole("alert")).toBeVisible();
    await expect(copy).toBeDisabled();
    await expect(show).toHaveCount(0);
    await input.press("Escape");
    await expect(decimal).toHaveValue("45");
  }
  await decimal.fill("");
  await decimal.press("Tab");
  await expect(decimal).toHaveValue("");
  await expect(hex).toHaveValue("");
  await expect(copy).toBeDisabled();
  await decimal.fill("256");
  await expect(page.locator("main").getByRole("alert")).toContainText("255");
  await page.getByRole("link", { name: "Abrir conversor" }).click();
  await expect(page.getByRole("textbox", { name: "Entrada" })).toHaveValue("256");
  await expect(page.locator("main output[for]")).toHaveText("1 0000 0000");
});

test("arrow keys, explicit bit entry and reset work without a pointer", async ({ page }) => {
  await page.goto("/");
  const { decimal, hex, bits, readWord } = controls(page);
  await expect(decimal).toBeEditable();
  await bits.first().focus();
  await expect(bits.first()).toBeFocused();
  await page.keyboard.type("10000001");
  await expect.poll(readWord).toBe("10000001");
  await expect(decimal).toHaveValue("129");
  await expect(hex).toHaveValue("81");
  await expect(bits.last()).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(bits.nth(6)).toBeFocused();
  await page.keyboard.press("Home");
  await expect(bits.first()).toBeFocused();
  await page.keyboard.press("End");
  await expect(bits.last()).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(decimal).toHaveValue("128");
  await bits.last().evaluate((key) => {
    const paste = new Event("paste", { bubbles: true, cancelable: true });
    Object.defineProperty(paste, "clipboardData", { value: { getData: () => "0011 0010" } });
    key.dispatchEvent(paste);
  });
  await expect(decimal).toHaveValue("50");
  await page.getByRole("button", { name: "Número al azar" }).click();
  await expect(decimal).not.toHaveValue("50");
  await page.getByRole("button", { name: "Restablecer el ejemplo" }).click();
  await expect(decimal).toHaveValue("45");
});

test("the static byte stays readable while the script is unavailable", async ({ page }) => {
  await page.route("**/*.js*", (route) =>
    route.fulfill({ contentType: "text/javascript", body: "" }),
  );
  await page.goto("/");
  const { decimal, octal, hex, show } = controls(page);
  await expect(decimal).toHaveValue("45");
  await expect(decimal).not.toBeEditable();
  await expect(hex).toHaveValue("2D");
  await expect(octal).toHaveValue("55");
  await expect(show).toHaveAttribute("href", /input=00101101/);
  await expect(page.locator("#guias a[href^='/conversiones/']")).toHaveCount(12);
  await expect(page.getByRole("link", { name: "Decimal a binario", exact: true })).toHaveAttribute(
    "href",
    "/conversiones/decimal-a-binario",
  );
});

test("enlarged text keeps all three byte values and each guide link readable", async ({ page }) => {
  await page.goto("/");
  const { decimal } = controls(page);
  await decimal.fill("255");
  await page.evaluate(() => document.fonts.ready);
  for (const width of [320, 390, 768, 1024]) {
    await page.setViewportSize({ width, height: 844 });
    for (const scale of [150, 200]) {
      const clipped = await page.evaluate(async (scale) => {
        document.documentElement.style.fontSize = scale + "%";
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        const elements = [
          document.documentElement,
          ...document.querySelectorAll("main input, main button, #guias, #guias a"),
        ];
        return elements
          .filter((element) => element.scrollWidth > element.clientWidth + 1)
          .map((element) => [
            element.id || element.getAttribute("aria-label") || element.tagName,
            element.scrollWidth,
            element.clientWidth,
          ]);
      }, scale);
      expect(clipped, width + "px at " + scale + "%").toEqual([]);
    }
  }
});

test("typing after the first click replaces the example and later clicks position the caret", async ({
  page,
  isMobile,
}) => {
  await page.goto("/");
  const { decimal, hex, octal, readWord } = controls(page);
  await expect(decimal).toBeEditable();
  for (const [field, text, word] of [
    [decimal, "177", "10110001"],
    [hex, "F0", "11110000"],
    [octal, "17", "00001111"],
  ]) {
    if (isMobile) await field.tap();
    else await field.click();
    await page.keyboard.type(text);
    await expect(field).toHaveValue(text);
    await expect.poll(readWord).toBe(word);
  }
  await octal.click({ position: { x: 2, y: 12 } });
  await expect
    .poll(() => octal.evaluate((input) => input.selectionStart === input.selectionEnd))
    .toBe(true);
});
