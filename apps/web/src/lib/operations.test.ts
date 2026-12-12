import { describe, expect, it } from "vitest";
import {
  clearOperands,
  decimalExample,
  evaluateWorkspace,
  groupBits,
  hexWord,
  initialWorkspace,
  operationLink,
  parseFormat,
  readOperationLink,
  resultDecimal,
  scaledDecimal,
  storedDecimal,
  verifyCalculation,
  type Workspace,
} from "./operations";
import { binarySummary, csvSummary, jsonSummary, textSummary } from "./operations-export";

function calculate(state: Workspace) {
  const { calculation } = evaluateWorkspace(state);
  if (!calculation) throw new Error("Expected a valid calculation");
  return calculation;
}

describe("arithmetic workspace", () => {
  it("never keeps the previous result after clearing, invalidating or changing format", () => {
    expect(resultDecimal(calculate(initialWorkspace))).toBe("18");
    for (const text of ["", " ", "12abc", "2.5", "-129", "128", "1e"]) {
      const { a, b, calculation } = evaluateWorkspace({
        ...initialWorkspace,
        a: { encoding: "decimal", text },
      });
      expect(a.value).toBeNull();
      expect(!!a.error).toBe(!!text);
      expect(b.value?.rawInt).toBe(5);
      expect(calculation).toBeNull();
    }
    const cleared = clearOperands(initialWorkspace, decimalExample(0, 0, "+", "8.8").format);
    expect(cleared.a.text).toBe("");
    expect(cleared.b.text).toBe("");
    expect(evaluateWorkspace(cleared).calculation).toBeNull();
  });

  it("honors sign, A1, A2 and exact binary word lengths", () => {
    for (const [encoding, raw] of [
      ["signed", -1],
      ["a1", -126],
      ["a2", -127],
    ] as const) {
      const state = { ...initialWorkspace, a: { encoding, text: "10000001" } };
      const data = calculate(state);
      expect(data.operandA.rawInt).toBe(raw);
      expect(data.result.resultDecimal).toBe(raw + 5);
      for (const text of ["", "101", "000000000", "0000000a", " 00000001"]) {
        expect(evaluateWorkspace({ ...state, a: { encoding, text } }).calculation).toBeNull();
      }
    }
  });

  it("validates the bit split without silently accepting malformed or out-of-range settings", () => {
    for (const f of ["0.1", "0.0", "8.-1", "1.32", "32.1", "8.2.1", "1e1.0", ".8", "3.", " 3.0"]) {
      expect(parseFormat(f)).toBeNull();
    }
    for (const f of ["1.0", "8.0", "8.8", "16.0", "16.8", "16.16", "24.8", "32.0", "1.31"]) {
      expect(parseFormat(f)?.name).toBe(f);
    }
  });

  it("verifies the wrapped word and distinguishes unsigned carry from signed overflow", () => {
    for (const [a, b, value, C, V, N, Z] of [
      [45, 88, -123, false, true, true, false],
      [-128, -1, 127, true, true, false, false],
      [-5, 5, 0, true, false, false, true],
      [-128, 0, -128, false, false, true, false],
    ] as const) {
      const data = calculate(decimalExample(a, b, "+", "8.0"));
      expect(data.result).toMatchObject({ resultDecimal: value, flags: { C, V, N, Z } });
      expect(verifyCalculation(data).matches).toBe(true);
      data.result.result = "00000001";
      expect(verifyCalculation(data).matches).toBe(false);
    }
  });

  it("uses the stored values in verification even if both entries round", () => {
    const state = decimalExample(0.249, 0.249, "+", "4.1");
    const data = calculate(state);
    expect(storedDecimal(data.operandA)).toBe("0");
    expect(verifyCalculation(data)).toEqual({ binary: "00000", decimal: "0", matches: true });
    expect(textSummary(data, state)).toContain("A (almacenado): 0");
  });

  it("compares the exact result for each fixed-point rounding mode and both saturation limits", () => {
    for (const [roundingMode, expected] of [
      ["nearest", "-0.0625"],
      ["half-away", "-0.125"],
      ["trunc", "-0.0625"],
      ["floor", "-0.125"],
    ] as const) {
      for (const [a, b, decimal, saturated] of [
        [-0.5, 0.1875, expected, false],
        [4, 4, "7.9375", true],
        [-4, 4, "-8", true],
      ] as const) {
        const state = { ...decimalExample(a, b, "×", "4.4"), roundingMode };
        const data = calculate(state);
        expect(verifyCalculation(data)).toMatchObject({ decimal, matches: true });
        expect(JSON.parse(jsonSummary(data, state))).toMatchObject({
          roundingMode,
          result: { saturated },
        });
      }
    }
  });

  it("preserves odd group sizes and exact 31-bit fractions", () => {
    expect(groupBits("100101011010", 5)).toBe("100 1010.1101 0");
    expect(scaledDecimal(-1, 31)).toBe("-0.0000000004656612873077392578125");
    expect(hexWord("11111")).toBe("0x1F");
  });
});

describe("arithmetic exports and links", () => {
  it("uses the example only when the link has no operation settings or operands", () => {
    expect(readOperationLink(new URLSearchParams())).toEqual(initialWorkspace);
    expect(readOperationLink(new URLSearchParams("utm_source=guide"))).toEqual(initialWorkspace);
    const state = readOperationLink(
      new URLSearchParams("format=4.4&op=mul&round=floor&aType=a2&bType=signed"),
    );
    expect(state).toEqual({
      a: { encoding: "a2", text: "" },
      b: { encoding: "signed", text: "" },
      format: parseFormat("4.4"),
      operation: "×",
      roundingMode: "floor",
    });
    expect(readOperationLink(new URLSearchParams("a=2"))?.b.text).toBe("");
  });

  it("keeps the existing plain sum clipboard formats byte-for-byte", () => {
    const data = calculate(initialWorkspace);
    expect(textSummary(data, initialWorkspace)).toBe(
      [
        "binaryx - Resultado",
        "====================================",
        "",
        "Formato: 8.0",
        "Operación: +",
        "Operando A: 13 (00001101)",
        "Operando B: 5 (00000101)",
        "Resultado: 18 (00010010)",
      ].join("\n"),
    );
    expect(binarySummary(data)).toBe("A: 00001101\nB: 00000101\nResultado: 00010010");
    expect(csvSummary(data, initialWorkspace)).toBe(
      [
        '"Campo","Valor"',
        '"Formato","8.0"',
        '"Operación","+"',
        '"A (decimal)","13"',
        '"A (bin)","00001101"',
        '"B (decimal)","5"',
        '"B (bin)","00000101"',
        '"Resultado (decimal)","18"',
        '"Resultado (bin)","00010010"',
      ].join("\n"),
    );
  });

  it("exports a 64-bit Booth product without coercing it through Number", () => {
    const state = decimalExample(2147483647, 2147483647, "×", "32.0");
    const data = calculate(state);
    const expected = "4611686014132420609";
    expect(resultDecimal(data)).toBe(expected);
    expect(hexWord(data.result.result)).toBe("0x3FFFFFFF00000001");
    expect(verifyCalculation(data).matches).toBe(true);
    expect(binarySummary(data)).toContain(data.result.result);
    expect(csvSummary(data, state)).toContain(expected);
    expect(textSummary(data, state)).toContain(expected);
    expect(JSON.parse(jsonSummary(data, state)).result.resultDecimal).toBe(expected);
  });

  it("round-trips mixed encodings, leading zeroes, signs, format and rounding", () => {
    const url = "https://example.org/operaciones?old=1#main";
    const state: Workspace = {
      ...decimalExample(0, 0, "×", "4.4"),
      roundingMode: "half-away",
      a: { encoding: "a1", text: "00000101" },
      b: { encoding: "decimal", text: "+1.25e+0" },
    };
    const shared = new URL(operationLink(url, state));
    expect(shared.searchParams.has("old")).toBe(false);
    expect(shared.hash).toBe("");
    expect(readOperationLink(shared.searchParams)).toEqual(state);
    expect(operationLink(url, initialWorkspace)).toBe("https://example.org/operaciones?a=13&b=5");
    expect(readOperationLink(new URLSearchParams("a=13&b=5"))).toEqual(initialWorkspace);
    for (const suffix of [
      "format=32.1",
      "format=33.0",
      "op=bad",
      "round=constructor",
      "aType=__proto__",
      "bType=bad",
    ]) {
      expect(readOperationLink(new URLSearchParams(suffix))).toBeNull();
      expect(readOperationLink(new URLSearchParams("a=13&b=5&" + suffix))).toBeNull();
    }
  });
});
