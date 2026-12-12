import { expect, test } from "@playwright/test";

const path = "/texto-binario";

function converter(page) {
  return {
    input: page.getByRole("textbox", { name: "Entrada", exact: true }),
    format: page.getByRole("combobox", { name: "Formato de entrada" }),
    encoding: page.getByRole("combobox", { name: "Codificación" }),
    output: page.locator("main output"),
    error: page.locator("main").getByRole("alert"),
  };
}

test("the HTML contains the worked example and all ASCII codes without JavaScript", async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false });
  try {
    await page.goto(path);
    await expect(converter(page).input).toHaveValue("Año");
    await expect(converter(page).output).toHaveText([
      "01000001 11000011 10110001 01101111",
      "41 C3 B1 6F",
      "65 195 177 111",
    ]);
    await expect(page.locator("#ascii tbody tr")).toHaveCount(128);
    await expect(page.locator('main a[href="/herramientas"]')).toBeVisible();
  } finally {
    await page.close();
  }
});

test("switching formats with the keyboard keeps UTF-8 bytes and input private", async ({
  page,
  baseURL,
}) => {
  await page.goto(path);
  const { input, format, output } = converter(page);
  await expect(input).toBeEditable();
  await input.fill("ñ🙂");
  await expect(output).toHaveText([
    "11000011 10110001 11110000 10011111 10011001 10000010",
    "C3 B1 F0 9F 99 82",
    "195 177 240 159 153 130",
  ]);
  await format.press("Enter");
  await expect(page.getByRole("option", { name: "Texto" })).toBeFocused();
  await page.keyboard.press("End");
  await expect(page.getByRole("option", { name: "Decimal", exact: true })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(input).toHaveValue("195 177 240 159 153 130");
  await input.fill("65 66");
  await expect(output).toHaveText(["AB", "01000001 01000010", "41 42"]);
  await format.click();
  await page.getByRole("option", { name: "Binario" }).click();
  await expect(input).toHaveValue("01000001 01000010");
  await input.fill("0100000101000011");
  await expect(output).toHaveText(["AC", "41 43", "65 67"]);
  await expect(page).toHaveURL(new URL(path, baseURL).href);
  await page.getByRole("button", { name: "Limpiar entrada" }).click();
  await expect(input).toBeFocused();
  await expect(output).toHaveText(["—", "—", "—"]);
});

test("invalid sequences clear previous results and strict ASCII rejects non-ASCII", async ({
  page,
}) => {
  await page.goto(path);
  const { input, format, encoding, output, error } = converter(page);
  await encoding.click();
  await page.getByRole("option", { name: "ASCII" }).click();
  await expect(input).toHaveAttribute("aria-invalid", "true");
  await expect(error).toContainText("ASCII");
  await expect(output).toHaveText(["—", "—", "—"]);
  await expect(page.getByRole("button", { name: "Copiar binario" })).toBeDisabled();
  await page.getByRole("button", { name: /Usar ejemplo Hola/ }).click();
  await expect(error).toHaveCount(0);
  await format.click();
  await page.getByRole("option", { name: "Hexadecimal" }).click();
  await input.fill("41 80");
  await expect(error).toContainText("byte 2");
  await encoding.click();
  await page.getByRole("option", { name: "UTF-8" }).click();
  await input.fill("C3");
  await expect(error).toContainText("UTF-8");
  await expect(page.getByRole("button", { name: "Copiar texto" })).toBeDisabled();
  await input.fill("c3 b1");
  await expect(output).toHaveText(["ñ", "11000011 10110001", "195 177"]);
  await page.getByRole("button", { name: /Usar ejemplo 🙂/ }).click();
  await expect(input).toHaveValue("F0 9F 99 82");
  await expect(output.first()).toHaveText("🙂");
});

test("copy writes the exact selected representation and reports clipboard denial", async ({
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
  await page.goto(path);
  const { input, format } = converter(page);
  await page.getByRole("button", { name: "Copiar hexadecimal" }).click();
  await expect.poll(() => page.evaluate(() => window.copied)).toBe("41 C3 B1 6F");
  await format.click();
  await page.getByRole("option", { name: "Hexadecimal" }).click();
  await input.fill("20 41 0A 42 20");
  await page.getByRole("button", { name: "Copiar texto" }).click();
  await expect.poll(() => page.evaluate(() => window.copied)).toBe(" A\nB ");
  await page.evaluate(() => {
    window.denyCopy = true;
  });
  await page.getByRole("button", { name: "Copiar decimal" }).click();
  await expect(page.getByText(/No se pudo copiar/)).toBeVisible();
});

test("ASCII search handles symbols, numeric formats, control names and no matches", async ({
  page,
}) => {
  await page.goto(path);
  const search = page.getByRole("searchbox", { name: /Buscar carácter/ });
  const rows = page.locator("#ascii tbody tr");
  await expect(rows).toHaveCount(128);
  await expect(search).toBeEditable();
  for (const query of ["A", "65", "0x41", "01000001"]) {
    await search.fill(query);
    await expect(rows.locator("th, td")).toHaveText(["A", "65", "41", "01000001"]);
  }
  await search.fill("salto de linea");
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText("LF");
  await expect(rows).toContainText("00001010");
  await search.fill("128");
  await expect(rows).toHaveCount(0);
  await expect(page.getByText(/Sin coincidencias/)).toBeVisible();
  await search.fill("");
  await expect(rows).toHaveCount(128);
  await expect(page.getByRole("region", { name: "Equivalencias ASCII" })).toHaveAttribute(
    "tabindex",
    "0",
  );
});

test("byte editing preserves CR and CRLF until LF conversion is explicit", async ({ page }) => {
  await page.goto(path);
  const { input, format, output } = converter(page);
  await format.click();
  await page.getByRole("option", { name: "Hexadecimal", exact: true }).click();
  const bytes = "41 0D 0A 42 0D 43";
  await input.fill(bytes);
  await format.click();
  await page.getByRole("option", { name: "Texto", exact: true }).click();
  await expect(input).not.toBeEditable();
  await expect(output.nth(1)).toHaveText(bytes);
  await format.click();
  await page.getByRole("option", { name: "Hexadecimal", exact: true }).click();
  await expect(input).toHaveValue(bytes);
  await format.click();
  await page.getByRole("option", { name: "Texto", exact: true }).click();
  await page.getByRole("button", { name: "Cambiar a LF y editar" }).click();
  await expect(input).toBeEditable();
  await expect(output.nth(1)).toHaveText("41 0A 42 0A 43");
});
