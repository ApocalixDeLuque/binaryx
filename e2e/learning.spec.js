import { test, expect } from "@playwright/test";

const answers = {
  bits: ["10", "40", "7"],
  bases: ["Octal", "1F₁₆", "00000110₂"],
  conversiones: ["13 y 1", "10010", "26"],
  "octal-y-hexadecimal": ["32₈", "11100011", "3.4₁₆"],
  fracciones: ["2.375", "0.11₂", "0.01₂"],
  "numeros-con-signo": ["1001", "−16", "11111101"],
  "suma-y-resta": ["Escribo 1 y llevo 1", "C = 0, V = 1", "1101"],
  multiplicacion: ["10100₂", "Sumo M a A", "1110 1001 0"],
  "punto-fijo": ["10", "0.25", "−8"],
  bytes: ["1234", "Error", "−2 °C"],
};

test("a first lesson explains mistakes and resumes after a reload", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  const decimal = page.getByRole("textbox", { name: "Decimal", exact: true });
  await decimal.fill("13");
  await expect(page.getByText("8 + 4 + 1 = 13", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Aprende desde cero" }).click();
  await expect(page.locator("main h1")).toHaveText("Bits y bytes");
  await expect(page.getByRole("table").first()).toBeVisible();
  await page.getByRole("link", { name: "Ir a la práctica" }).click();
  const quiz = page.locator("#practica");
  await quiz.getByRole("button", { name: "Ver pista" }).click();
  await expect(quiz.getByRole("status")).not.toBeEmpty();
  await quiz.getByRole("button", { name: "02", exact: true }).click();
  await expect(quiz.getByRole("status")).toContainText("Inténtalo de nuevo");
  await quiz.getByText("Ver explicación").click();
  await expect(quiz.locator("details p")).toBeVisible();
  await quiz.getByRole("button", { name: "10", exact: true }).click();
  await expect(quiz.getByRole("status")).toContainText("Correcto");
  await page.reload();
  await expect(quiz).toContainText("Pregunta 2 de 3");
  await page.getByRole("link", { name: "Todo el curso" }).click();
  await expect(page.getByRole("link", { name: /Bits y bytes/ })).toContainText("1/3");
  await page.getByRole("link", { name: "Continuar" }).click();
  await expect(quiz).toContainText("Pregunta 2 de 3");
  expect(errors).toEqual([]);
});

test("complete all ten lessons, reopen saved results and practise again", async ({ page }) => {
  test.setTimeout(120000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/aprender/bits");
  const quiz = page.locator("#practica");
  for (const [slug, keys] of Object.entries(answers)) {
    await test.step(slug, async () => {
      await expect(page).toHaveURL(new RegExp("/aprender/" + slug + "$"));
      for (const [i, label] of keys.entries()) {
        await expect(quiz).toContainText("Pregunta " + (i + 1) + " de 3");
        await quiz.getByRole("button", { name: label, exact: true }).click();
        await expect(quiz.getByRole("status")).toContainText("Correcto");
        await quiz
          .getByRole("button", { name: i === 2 ? "Ver resultado" : "Siguiente pregunta" })
          .click();
      }
      await expect(quiz).toContainText("Resolviste las 3 preguntas");
      if (slug !== "bytes") await page.getByRole("link", { name: /^Siguiente/ }).click();
    });
  }
  await page.reload();
  await expect(quiz).toContainText("Resolviste las 3 preguntas");
  await quiz.getByRole("button", { name: "Volver a practicar" }).click();
  await expect(quiz).toContainText("Pregunta 1 de 3");
  await page.getByRole("link", { name: "Todo el curso" }).click();
  await expect(page.getByText("10 de 10 completas")).toBeVisible();
  await page.getByRole("link", { name: "Resolver el reto final" }).click();
  await expect(page).toHaveURL(/#reto$/);
  expect(errors).toEqual([]);
});

test("the four-bit puzzle, byte table and glossary work from the top navigation", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Aprender", exact: true }).click();
  const puzzle = page.getByRole("region", { name: "Forma el 5 en binario" });
  await puzzle.getByRole("button", { name: "Bit en 0. 4 si lo activas" }).click();
  await puzzle.getByRole("button", { name: "Bit en 0. 1 si lo activas" }).click();
  await expect(puzzle.getByRole("button", { name: "Bit en 1. 4 en la suma" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(puzzle.getByRole("status")).toContainText("0101 en binario vale 5");
  await puzzle.getByRole("button", { name: "Probar otro número" }).click();
  await expect(page.getByRole("heading", { name: "Forma el 10 en binario" })).toBeVisible();
  await page.getByRole("link", { name: "Tabla de conversiones" }).click();
  const field = page.getByRole("textbox", { name: "Buscar número" });
  await field.fill("45");
  const values = page.locator("#tabla dd");
  await expect(values).toHaveText(["45", "00101101", "55", "2D"]);
  await expect(page.locator("#tabla tr[aria-current]>*")).toHaveText([
    "45",
    "00101101",
    "55",
    "2D",
  ]);
  await page.getByRole("combobox", { name: "Base", exact: true }).click();
  await page.getByRole("option", { name: "Hexadecimal" }).click();
  await expect(field).toHaveValue("2D");
  await field.fill("100");
  await expect(field).toHaveAttribute("aria-invalid", "true");
  await expect(values).toHaveCount(0);
  await field.fill("ff");
  await expect(values).toHaveText(["255", "11111111", "377", "FF"]);
  await expect(page.getByRole("button", { name: "Página siguiente" })).toBeDisabled();
  await page.getByRole("link", { name: "Glosario", exact: true }).click();
  const terms = page.locator("#glosario details");
  await expect(terms).toHaveCount(18);
  await terms.first().locator("summary").click();
  await expect(terms.first().locator("p")).toContainText("1 + 1 = 10");
  await page.getByRole("link", { name: "Ver el cálculo paso a paso" }).click();
  await expect(page.locator("main output[for]")).toHaveText("255");
});

test("final challenge validates typed representations and explains wrong answers", async ({
  page,
}) => {
  await page.goto("/aprender#reto");
  const form = page.locator("#reto");
  const input = form.getByRole("textbox");
  for (const [i, entry] of ["0x2d", "0000 1101", "−10", "-6", "-1,5"].entries()) {
    await expect(form).toContainText("Problema " + (i + 1) + " de 5");
    await input.fill(i === 4 ? "-1.50000000000000001" : "10");
    await form.getByRole("button", { name: "Comprobar" }).click();
    await expect(form.getByRole("status")).toContainText("Revisa tu respuesta");
    if (i === 3) {
      await form.getByRole("link", { name: "Repasar la lección" }).click();
      await expect(page).toHaveURL(/suma-y-resta#repaso$/);
      await page.goBack();
      await expect(form).toContainText("Problema 4 de 5");
      await expect(input).toHaveValue("10");
      await form.getByRole("link", { name: "Repasar la lección" }).click();
      await page.getByRole("link", { name: "Volver al reto" }).click();
      await expect(input).toHaveValue("10");
      await page.reload();
      await expect(form.getByRole("status")).toContainText("Revisa tu respuesta");
      await expect(input).toHaveValue("10");
    }
    await input.fill(entry);
    await input.press("Enter");
    await expect(form.getByRole("status")).toContainText(
      i === 4 ? "Resolviste los cinco" : "Correcto",
    );
    await form
      .getByRole("button", { name: i === 4 ? "Volver a empezar" : "Siguiente problema" })
      .click();
    await expect(input).toHaveValue("");
  }
  await expect(form).toContainText("Problema 1 de 5");
});

test("study and practice work even when the browser blocks progress storage", async ({ page }) => {
  await page.addInitScript(() => {
    const setItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key.startsWith("binaryx.")) throw new Error("Storage unavailable");
      setItem.call(this, key, value);
    };
  });
  await page.goto("/aprender/bits#practica");
  const quiz = page.locator("#practica");
  await quiz.getByRole("button", { name: "10", exact: true }).click();
  await expect(quiz).toContainText("no pudo guardar");
  await quiz.getByRole("button", { name: "Siguiente pregunta" }).click();
  await expect(quiz).toContainText("Pregunta 2 de 3");
});
