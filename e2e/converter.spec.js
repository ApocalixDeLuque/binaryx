import { test, expect } from "@playwright/test";

const bases = [
  ["binary", "binario", "101010"],
  ["octal", "octal", "52"],
  ["decimal", "decimal", "42"],
  ["hexadecimal", "hexadecimal", "2A"],
];

function converter(page) {
  return {
    input: page.getByRole("textbox", { name: "Entrada" }),
    output: page.locator("main output[for]"),
    swap: page.getByRole("button", { name: "Intercambiar bases" }),
    clear: page.getByRole("button", { name: "Limpiar entrada" }),
    copy: page.getByRole("button", { name: "Copiar resultado" }),
  };
}

test("every guide opens the matching pair and converts an edited number", async ({ page }) => {
  for (const [from, source, input] of bases) {
    for (const [to, target, expected] of bases) {
      if (from === to) continue;
      await test.step(`${source} a ${target}`, async () => {
        await page.goto(`/conversiones/${source}-a-${target}`);
        const tool = converter(page);
        await expect(page.getByRole("combobox", { name: "Base de entrada" })).toContainText(
          new RegExp(source, "i"),
        );
        await expect(page.getByRole("combobox", { name: "Base de salida" })).toContainText(
          new RegExp(target, "i"),
        );
        await expect(tool.input).not.toHaveValue("");
        await tool.input.fill(input);
        await expect
          .poll(async () => (await tool.output.innerText()).replace(/\s/g, "").replace(/^0+/, ""))
          .toBe(expected);
      });
    }
  }
});

test("swap preserves the value and clearing persists across reload", async ({ page }) => {
  await page.goto("/conversiones?from=decimal&to=binary&input=42");
  const { input, output, swap, clear, copy } = converter(page);
  await expect(input).toHaveValue("42");
  await expect(output).toHaveText("0010 1010");
  await swap.click();
  await expect(input).toHaveValue("00101010");
  await expect(output).toHaveText("42");
  await page.reload();
  await expect(output).toHaveText("42");
  await clear.click();
  await expect(input).toBeFocused();
  await expect(copy).toBeDisabled();
  await page.reload();
  await expect(input).toHaveValue("");
  await expect(output).toHaveText("—");
  await page.goto("/conversiones/decimal-a-binario");
  await expect(input).not.toHaveValue("");
  await clear.click();
  await page.reload();
  await expect(input).toHaveValue("");
});

test("invalid digits cannot leave an old answer or a working copy button", async ({ page }) => {
  await page.goto("/conversiones?from=binary&to=decimal&input=1010");
  const { input, output, copy } = converter(page);
  await expect(output).toHaveText("10");
  await input.fill("102");
  await expect(input).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("main").getByRole("alert")).toBeVisible();
  await expect(copy).toBeDisabled();
  await expect(output).toHaveText("—");
  await input.fill("0");
  await expect(output).toHaveText("0");
  await expect(copy).toBeEnabled();
  await input.fill("1".repeat(128));
  await expect(output).toHaveText("340,282,366,920,938,463,463,374,607,431,768,211,455");
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth))
    .toBeLessThanOrEqual(1);
});

test("keyboard changes the base, and escape returns focus without changing it", async ({
  page,
}) => {
  await page.goto("/conversiones?from=decimal&to=binary&input=254");
  const target = page.getByRole("combobox", { name: "Base de salida" });
  await target.press("Enter");
  await expect(page.getByRole("listbox")).toBeVisible();
  await expect(page.getByRole("option", { name: /Binario/ })).toBeFocused();
  await page.keyboard.press("End");
  await expect(page.getByRole("option", { name: /Hexadecimal/ })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(target).toContainText("Hexadecimal");
  await expect(converter(page).output).toHaveText("FE");
  await target.press("Space");
  await expect(page.getByRole("option", { name: /Hexadecimal/ })).toBeFocused();
  await page.keyboard.press("Home");
  await expect(page.getByRole("option", { name: /Decimal/ })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(target).toBeFocused();
  await expect(target).toContainText("Hexadecimal");
});

test("copy distinguishes raw digits, grouped digits, a shareable URL and permission failure", async ({
  page,
  baseURL,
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
  const calculation = new URL(
    "/conversiones?from=decimal&to=hexadecimal&input=-276&signed=1",
    baseURL,
  );
  await page.goto(calculation.href);
  const { input, output, copy } = converter(page);
  await expect(output).toHaveText("FE EC");
  await copy.click();
  await expect.poll(() => page.evaluate(() => window.copied)).toBe("FEEC");
  await page.getByRole("button", { name: "Formatos para copiar" }).click();
  await page.getByRole("menuitem", { name: "Copiar con agrupación" }).click();
  await expect.poll(() => page.evaluate(() => window.copied)).toBe("FE EC");
  await page.getByRole("button", { name: "Copiar enlace" }).click();
  await expect.poll(() => page.evaluate(() => window.copied)).toBe(calculation.href);
  const link = await page.evaluate(() => window.copied);
  await page.goto(link);
  await expect(input).toHaveValue("-276");
  await expect(output).toHaveText("FE EC");
  await page.evaluate(() => {
    window.denyCopy = true;
  });
  await copy.click();
  await expect(page.getByRole("alert").filter({ hasText: "No se pudo copiar" })).toBeVisible();
});

test("small negative fractions and large padded words retain the right representation", async ({
  page,
}) => {
  await page.goto("/conversiones?from=decimal&to=binary&input=-0.25");
  const { output, input } = converter(page);
  await expect(output).toHaveText("-0.01");
  await input.fill("9007199254740993");
  await expect
    .poll(async () => (await output.innerText()).replace(/\s/g, ""))
    .toBe("1" + "0".repeat(52) + "1");
  await page.goto("/conversiones?from=binary&to=decimal&input=11111111&signed=1");
  await expect(output).toHaveText("-1");
});

test("signed conversion preserves width, value and byte order on swap and back", async ({
  page,
}) => {
  await page.goto("/conversiones?from=decimal&to=hexadecimal&input=-276");
  const { output, swap, input } = converter(page);
  await expect(output).toHaveText("-1 14");
  await page.getByRole("switch", { name: /Complemento a dos/ }).click();
  await expect(output).toHaveText("FE EC");
  await expect(page.locator("main dd").filter({ hasText: /^EC FE$/ })).toBeVisible();
  await swap.click();
  await expect(input).toHaveValue("FEEC");
  await expect(output).toHaveText("-276");
  await page.goBack();
  await expect(input).toHaveValue("-276");
  await expect(output).toHaveText("FE EC");
  await page.goto("/conversiones?from=decimal&to=binary&input=-13&signed=1&bits=16");
  await expect(output).toHaveText("1111 1111 1111 0011");
  await swap.click();
  await expect(output).toHaveText("-13");
  await swap.click();
  await expect(output).toHaveText("1111 1111 1111 0011");
});

test("overflowing steps and results are accessible to keyboard users", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  for (const query of [
    "from=decimal&to=binary&input=0.1",
    "from=hexadecimal&to=binary&input=" + "F".repeat(290),
    "from=binary&to=decimal&input=" + "1".repeat(160),
  ]) {
    await page.goto("/conversiones?" + query);
    await expect(converter(page).output).not.toHaveText("—");
    await page.evaluate(() => document.fonts.ready);
    const invalid = await page
      .locator(
        'main [data-slot="table-container"], main output[for], main [aria-label="Bits y pesos de posición"]',
      )
      .evaluateAll((elements) =>
        elements
          .filter(
            (el) =>
              (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1) &&
              el.tabIndex < 0,
          )
          .map((el) => el.outerHTML.slice(0, 200)),
      );
    expect(invalid).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  }
});

test("negative zero preserves the selected width when regrouped or shared", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (value) => {
          window.copied = value;
        },
      },
    });
  });
  await page.goto("/conversiones?input=-0&bits=16");
  const { output } = converter(page);
  await expect(output).toHaveText("0000 0000 0000 0000");
  await page.getByRole("switch", { name: "Agrupar dígitos" }).click();
  await expect(output).toHaveText("0000000000000000");
  await page.getByRole("button", { name: "Copiar enlace" }).click();
  await expect.poll(() => page.evaluate(() => window.copied)).toContain("bits=16");
  await page.goto(await page.evaluate(() => window.copied));
  await expect(output).toHaveText("0000000000000000");
});

test("maximum binary words survive reload and shared links without oversized HTTP requests", async ({
  page,
  browser,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (value) => {
          window.copied = value;
        },
      },
    });
  });
  const word = "1011".repeat(4096);
  const hex = "B".repeat(4096);
  const { input, output, clear } = converter(page);
  await page.goto("/conversiones?from=binary&to=hexadecimal");
  await input.fill(word);
  const readAnswer = async () => (await output.innerText()).replace(/\s/g, "");
  await expect.poll(readAnswer).toBe(hex);
  await expect.poll(() => new URL(page.url()).hash.length).toBeGreaterThan(0);
  expect(new URL(page.url()).search.length).toBeLessThan(4096);
  expect((await page.reload()).status()).toBe(200);
  await expect(input).toHaveValue(word);
  await expect.poll(readAnswer).toBe(hex);
  await page.getByRole("button", { name: "Copiar enlace" }).click();
  await expect.poll(() => page.evaluate(() => window.copied)).toBeTruthy();
  const link = await page.evaluate(() => window.copied);
  expect(new URL(link).search.length).toBeLessThan(4096);
  // The recipient has no cache or history from the sender.
  const recipient = await browser.newPage();
  try {
    expect((await recipient.goto(link)).status()).toBe(200);
    const shared = converter(recipient);
    await expect(shared.input).toHaveValue(word);
    await expect.poll(async () => (await shared.output.innerText()).replace(/\s/g, "")).toBe(hex);
  } finally {
    await recipient.close();
  }
  await clear.click();
  await expect(input).toHaveValue("");
  expect(new URL(page.url()).hash).toBe("");
  await page.reload();
  await expect(input).toHaveValue("");
});

test("the largest unsigned word verifies and swaps through decimal", async ({ page }) => {
  const word = "1".repeat(16384);
  const decimal = (2n ** 16384n - 1n).toString();
  const { input, output, swap } = converter(page);
  await page.goto("/conversiones?from=binary&to=decimal");
  const raw = async () => (await output.innerText()).replace(/[\s,]/g, "");
  await input.fill(word);
  await expect.poll(raw).toBe(decimal);
  await expect(
    page.getByText("Al volver a binario se recupera el valor de entrada."),
  ).toBeVisible();
  await swap.click();
  await expect(input).toHaveValue(decimal);
  await expect.poll(raw).toBe(word);
  await expect(
    page.getByText("Al volver a decimal se recupera el valor de entrada."),
  ).toBeVisible();
  await page.reload();
  await expect(input).toHaveValue(decimal);
  await expect.poll(raw).toBe(word);
});
