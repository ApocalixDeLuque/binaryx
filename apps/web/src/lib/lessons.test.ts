import { describe, expect, it } from "vitest";
import { answer, calculateConversion, defaultConversion } from "@/components/conversion-state";
import { readConversionUrl } from "@/components/conversion-url";
import { addBinary, fixedPointMultiply } from "./binary-math";
import { conversionGuides } from "./conversion-guides";
import { lessons } from "./lessons";
import { evaluateWorkspace, readOperationLink, verifyCalculation } from "./operations";

const keys: Record<string, string[]> = {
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

function lesson(slug: string) {
  const found = lessons.find((item) => item.slug === slug);
  if (!found) throw new Error(slug);
  return found;
}

function rows(slug: string, section: number) {
  const table = lesson(slug).sections[section].table;
  if (!table) throw new Error(`Missing table in ${slug}, section ${section}`);
  return table.rows;
}

function tool(slug: string, pathname: string) {
  const url = new URL(lesson(slug).tool.href, "https://example.org");
  expect(url.origin).toBe("https://example.org");
  expect(url.pathname).toBe(pathname);
  return url;
}

function calculation(slug: string) {
  const state = readOperationLink(tool(slug, "/operaciones").searchParams);
  if (!state) throw new Error(slug);
  const { calculation: data } = evaluateWorkspace(state);
  if (!data) throw new Error(slug);
  expect(verifyCalculation(data).matches).toBe(true);
  return data;
}

describe("Spanish lessons", () => {
  it("orders the course and keeps all practice prompts distinct", () => {
    expect(lessons.map(({ slug }) => slug)).toEqual(Object.keys(keys));
    const questions = lessons.flatMap(({ questions }) => questions);
    expect(new Set(questions.map((q) => q.prompt)).size).toBe(30);
    expect(new Set(questions.map((q) => q.hint)).size).toBe(30);
  });

  it.each(lessons)("checks the answer key, tables and guide for $slug", (item) => {
    expect(item.questions.map((q) => q.answers[q.correct])).toEqual(keys[item.slug]);
    for (const q of item.questions) {
      expect(new Set(q.answers).size).toBe(3);
      expect(q.hint.trim()).toBeTruthy();
      expect(q.explanation.trim()).toBeTruthy();
      expect(q.hint).not.toBe(q.explanation);
    }
    expect(item.sections.length).toBeGreaterThanOrEqual(2);
    expect(item.sections.length).toBeLessThanOrEqual(4);
    expect(item.sections.some((section) => section.steps?.length)).toBe(true);
    expect(item.sections.some((section) => section.table)).toBe(true);
    for (const { table } of item.sections) {
      if (!table) continue;
      expect(table.rows.length).toBeGreaterThan(0);
      for (const row of table.rows) expect(row).toHaveLength(table.columns.length);
    }
    if (item.guide) expect(conversionGuides.map((guide) => guide.href)).toContain(item.guide);
  });
});

describe("Prefilled examples", () => {
  it.each([
    ["bits", "binary", "decimal", "00101101", false, "45"],
    ["bases", "hexadecimal", "decimal", "10", false, "16"],
    ["conversiones", "decimal", "binary", "22", false, "00010110"],
    ["octal-y-hexadecimal", "binary", "hexadecimal", "101101.101", false, "2D.A"],
    ["fracciones", "decimal", "binary", "0.625", false, "0.101"],
    ["numeros-con-signo", "decimal", "binary", "-5", true, "11111011"],
    ["bytes", "hexadecimal", "decimal", "FFFB", true, "-5"],
  ] as const)(
    "reproduces the exact conversion for %s",
    (slug, from, to, input, signed, expected) => {
      const state = readConversionUrl(tool(slug, "/conversiones"), defaultConversion());
      expect(state).toMatchObject({ from, to, input, signed });
      const { result, error } = calculateConversion(state);
      if (!result) throw new Error(error);
      expect(answer(result, state.signed)).toBe(expected);
    },
  );

  it("subtracts by adding the negative operand in four bits", () => {
    expect(calculation("suma-y-resta")).toMatchObject({
      method: "sum",
      operandA: { bin: "0101" },
      operandB: { bin: "1101" },
      result: { result: "0010", resultDecimal: 2, flags: { C: true, V: false } },
    });
  });

  it("matches every register after each Booth shift and the full signed product", () => {
    const data = calculation("multiplicacion");
    if (data.method !== "booth") throw new Error(data.method);
    expect(data.result).toMatchObject({ result: "11110001", resultDecimal: 3 * -5 });
    const actions = { "A=A-M": "A − M", "A=A+M": "A + M", none: "Sin cambio" };
    expect(rows("multiplicacion", 2)).toEqual(
      data.result.steps.map((step) => [
        String(step.i),
        `${step.Q0}${step.Qm1}`,
        actions[step.operation],
        step.A,
        step.Q,
        String(step.Qm1_new),
      ]),
    );
  });

  it("separates input scaling, rounding a negative tie and saturation in 4.2", () => {
    const data = calculation("punto-fijo");
    expect(data).toMatchObject({
      method: "fixed",
      format: "4.2",
      roundingMode: "nearest",
      result: {
        Af: -5,
        Bf: 6,
        productExact: "-30",
        roundedExact: "-7",
        result: "111001",
        resultDecimal: -1.75,
        saturated: false,
      },
    });
    const format = data.operandA.format;
    for (const [index, mode] of (["nearest", "half-away", "trunc", "floor"] as const).entries()) {
      const product = fixedPointMultiply(-1.25, 1.5, mode, format);
      const [, integer, decimal] = rows("punto-fijo", 1)[index];
      expect([integer, decimal]).toEqual(
        [product.roundedExact, String(product.resultDecimal)].map((s) => s.replace("-", "−")),
      );
    }
    expect(fixedPointMultiply(3, 3, "nearest", format)).toMatchObject({
      saturated: true,
      resultDecimal: 7.75,
    });
    expect(fixedPointMultiply(-3, 3, "nearest", format)).toMatchObject({
      saturated: true,
      resultDecimal: -8,
    });
  });
});

describe("Worked tables", () => {
  it("keeps every position and contribution of 00101101", () => {
    const bits = rows("bits", 1);
    expect(bits.map((row) => row[2]).join("")).toBe("00101101");
    bits.forEach(([position, weight, bit, contribution], index) => {
      expect(Number(position)).toBe(7 - index);
      expect(Number(weight)).toBe(2 ** (7 - index));
      expect(Number(contribution)).toBe(Number(bit) * Number(weight));
    });
  });

  it("reconstructs 22 by division and then by reading the bits in reverse order", () => {
    let n = 22;
    let word = "";
    for (const [input, quotient, remainder, partial] of rows("conversiones", 0)) {
      expect([input, quotient, remainder]).toEqual([n, Math.floor(n / 2), n % 2].map(String));
      word = (n % 2) + word;
      expect(partial).toBe(word);
      n = Math.floor(n / 2);
    }
    expect(word).toBe((22).toString(2));
    expect(rows("conversiones", 2).map(([bits, , total]) => [bits, Number(total)])).toEqual(
      Array.from(word, (_, i) => {
        const prefix = word.slice(0, i + 1);
        return [prefix, Number.parseInt(prefix, 2)];
      }),
    );
  });

  it("preserves nibble width and uppercase hexadecimal digits for all 16 values", () => {
    expect(rows("octal-y-hexadecimal", 0)).toEqual(
      Array.from({ length: 16 }, (_, n) => [
        String(n),
        n.toString(2).padStart(4, "0"),
        n.toString(8),
        n.toString(16).toUpperCase(),
      ]),
    );
  });

  it("compares the neighboring four-bit fractions to 0.1", () => {
    const alternatives = rows("fracciones", 2);
    expect(alternatives.map(([, bits]) => bits)).toEqual(["0.0001", "0.0010"]);
    for (const [, bits, decimal, distance] of alternatives) {
      const value = Number.parseInt(bits.slice(2), 2) / 16;
      expect(Number(decimal)).toBe(value);
      expect(Number(distance)).toBeCloseTo(Math.abs(value - 0.1), 10);
    }
  });

  it("represents −5 in three encodings and scales signed six-bit words", () => {
    const signed = rows("numeros-con-signo", 0).map(([, bits]) => Number.parseInt(bits, 2));
    expect(signed).toEqual([8 + 5, 15 - 5, 16 - 5]);
    for (const [word, raw, decimal] of rows("punto-fijo", 0)) {
      expect(word).toMatch(/^[01]{4}\.[01]{2}$/);
      const unsigned = Number.parseInt(word.replace(".", ""), 2);
      const integer = unsigned >= 32 ? unsigned - 64 : unsigned;
      expect(Number(raw.replace("−", "-"))).toBe(integer);
      expect(Number(decimal.replace("−", "-"))).toBe(integer / 4);
    }
  });

  it("propagates carry one column at a time for 5 + 3", () => {
    let carry = 0;
    rows("suma-y-resta", 0).forEach((row, i) => {
      const a = (5 >> i) & 1;
      const b = (3 >> i) & 1;
      const sum = a + b + carry;
      expect(row).toEqual([String(i), `${a} + ${b} + ${carry}`, String(sum % 2), String(sum >> 1)]);
      carry = sum >> 1;
    });
  });

  it("separates outgoing carry from signed overflow", () => {
    for (const [expression, sum, carry, overflow] of rows("suma-y-resta", 1)) {
      const [a, b] = expression.split(" + ");
      const { result, flags } = addBinary(a, b);
      expect([sum, carry, overflow]).toEqual([result, String(+flags.C), String(+flags.V)]);
    }
  });

  it("reads the sensor field separately from its flags", () => {
    const bytes = Uint8Array.from(rows("bytes", 0), ([, hex]) => Number.parseInt(hex, 16));
    expect(new DataView(bytes.buffer).getInt16(0, true) / 4).toBe(-1.25);
    for (const [bit, , value] of rows("bytes", 2)) {
      expect((bytes[2] >> Number(bit)) & 1).toBe(Number(value));
    }
  });
});
