import { describe, expect, it } from "vitest";
import {
  convertRadix,
  convertRadixLines,
  MAX_RADIX_LENGTH,
  MAX_RADIX_LINES,
  MAX_RADIX_PLACES,
  type RadixOptions,
} from "./radix";

const defaults: RadixOptions = { from: 3, to: 10, places: 16, mode: "period" };

function convert(
  input: string,
  from: number,
  to: number,
  places = 16,
  mode: RadixOptions["mode"] = "period",
) {
  return convertRadix(input, { from, to, places, mode });
}

describe("arbitrary radices", () => {
  it("preserves integers beyond the safe Number range in all 1,225 base pairs", () => {
    const value = BigInt("-123456789012345678901234567890123456789");
    for (let from = 2; from <= 36; from++) {
      for (let to = 2; to <= 36; to++) {
        expect(convert(value.toString(from), from, to)).toEqual({
          value: value.toString(to).toUpperCase(),
          kind: "exact",
          periodic: false,
        });
      }
    }
  });

  it("round-trips a fraction through every base, including nondecimal periods", () => {
    // A denominator of at most 36 has fewer than 36 nonzero remainders.
    for (let from = 2; from <= 36; from++) {
      for (let to = 2; to <= 36; to++) {
        const result = convert("-1.1", from, to, MAX_RADIX_PLACES);
        if ("error" in result) throw new Error(result.error);
        expect(["exact", "repeating"]).toContain(result.kind);
        expect(convert(result.value, to, from)).toEqual({
          value: "-1.1",
          kind: "exact",
          periodic: false,
        });
      }
    }
  });

  it("reads signs, comma or point and mixed case as exact rational input", () => {
    expect(convert("  +102  ", 3, 10)).toMatchObject({ value: "11" });
    expect(convert("-fF,a", 16, 10)).toMatchObject({ value: "-255.625" });
    expect(convert(".5", 10, 36)).toMatchObject({ value: "0.I" });
    expect(convert("Z.z", 36, 6)).toMatchObject({ value: "55.55" });
    expect(convert("-000.000", 10, 3)).toMatchObject({ value: "0" });
    expect(convert("9007199254740993.125", 10, 16)).toMatchObject({ value: "20000000000001.2" });
    expect(convert("0." + "0".repeat(62) + "1", 2, 8, 21)).toMatchObject({
      value: "0." + "0".repeat(20) + "1",
      kind: "exact",
    });
  });

  it("returns the minimal period even if the cycle closes on the last place", () => {
    expect(convert("-0.1", 3, 10, 1)).toEqual({
      value: "-0.(3)",
      kind: "repeating",
      periodic: true,
    });
    expect(convert("0.1", 10, 2, 5)).toEqual({
      value: "0.0(0011)",
      kind: "repeating",
      periodic: true,
    });
    expect(convert("0.0(0011)", 2, 10)).toEqual({ value: "0.1", kind: "exact", periodic: false });
    expect(convert("-0.(3)", 10, 3)).toMatchObject({ value: "-0.1" });
    expect(convert("0.1(66)", 10, 10)).toMatchObject({ value: "0.1(6)" });
    expect(convert("Z.(z)", 36, 10)).toMatchObject({ value: "36" });
    expect(convert("0.0(0)", 10, 2)).toMatchObject({ value: "0", kind: "exact" });
  });

  it("distinguishes capped periodic expansions from capped terminating fractions", () => {
    expect(convert("0.1", 10, 2, 4)).toEqual({
      value: "0.0001",
      kind: "truncated",
      periodic: true,
    });
    expect(convert("0.125", 10, 2, 2)).toEqual({
      value: "0.00",
      kind: "truncated",
      periodic: false,
    });
    expect(convert("0.125", 10, 2, 3)).toEqual({ value: "0.001", kind: "exact", periodic: false });
    expect(convert("0.1", 7, 10, 2, "round")).toEqual({
      value: "0.14",
      kind: "rounded",
      periodic: true,
    });
    expect(convert("0.2", 3, 10, 3, "truncate")).toEqual({
      value: "0.666",
      kind: "truncated",
      periodic: true,
    });
    expect(convert("0.2", 3, 10, 3, "round")).toEqual({
      value: "0.667",
      kind: "rounded",
      periodic: true,
    });
    expect(convert("0.1", 2, 10, 1, "round")).toEqual({
      value: "0.5",
      kind: "exact",
      periodic: false,
    });
  });

  it("rounds ties away from zero, carries through the point and suppresses negative zero", () => {
    expect(convert("-0.5", 10, 3, 1, "round")).toMatchObject({ value: "-0.2" });
    expect(convert("-0.5", 10, 3, 0, "round")).toMatchObject({ value: "-1" });
    expect(convert("0.5", 10, 2, 0, "round")).toMatchObject({ value: "1" });
    expect(convert("-FF.F8", 16, 16, 1, "round")).toMatchObject({ value: "-100.0" });
    expect(convert("-0.5", 10, 3, 0, "truncate")).toMatchObject({ value: "0" });
    expect(convert("-0.0001", 10, 10, 2, "round")).toMatchObject({ value: "0.00" });
    expect(convert("1.49999999999999999999999999999999", 10, 10, 0, "round")).toMatchObject({
      value: "1",
    });
  });

  it("rejects invalid syntax, digits, base and precision without coercion", () => {
    for (const input of [
      "",
      ".",
      "-",
      "+",
      "1.",
      "1..2",
      "1,2.0",
      "1 0",
      "1/2",
      "1.()",
      "1(2)",
      "1.(2)0",
      "ß",
      "ı",
      "２",
      "1e+2",
    ]) {
      expect(convert(input, 36, 10)).toHaveProperty("error");
    }
    for (const input of ["3", "0.3", "0.(3)", "0x10"]) {
      expect(convert(input, 3, 10)).toMatchObject({ error: expect.stringContaining("base 3") });
    }
    for (const base of [1, 37, NaN, Infinity, 2.5]) {
      expect(convert("0", base, 10)).toHaveProperty("error");
      expect(convert("0", 10, base)).toHaveProperty("error");
    }
    for (const places of [-1, 1.5, NaN, MAX_RADIX_PLACES + 1]) {
      expect(convert("0", 3, 10, places)).toHaveProperty("error");
    }
  });
});

describe("batch input", () => {
  it("preserves line positions, including internal blanks, and accepts a final newline", () => {
    expect(convertRadixLines("102\r\n\r\n3\n-0.1\r", defaults)).toMatchObject({
      error: "",
      rows: [
        { value: "11" },
        { error: "Falta un número." },
        { error: expect.stringContaining("base 3") },
        { value: "-0.(3)" },
      ],
    });
    expect(convertRadixLines("", defaults)).toEqual({ error: "", rows: [] });
  });

  it("isolates an oversized row and never converts a silently cropped batch", () => {
    const line = "2".repeat(MAX_RADIX_LENGTH);
    expect(convertRadixLines(line + "0\n1", defaults).rows).toMatchObject([
      { error: expect.stringContaining(String(MAX_RADIX_LENGTH)) },
      { value: "1" },
    ]);
    const batch = (line + "\r\n").repeat(MAX_RADIX_LINES);
    const accepted = convertRadixLines(batch, defaults);
    expect(accepted.rows).toHaveLength(MAX_RADIX_LINES);
    expect(accepted.rows[0]).toMatchObject({
      value: String(BigInt(3) ** BigInt(MAX_RADIX_LENGTH) - BigInt(1)),
    });
    for (const tooBig of [batch + "1", "1\n".repeat(MAX_RADIX_LINES + 1)]) {
      const rejected = convertRadixLines(tooBig, defaults);
      expect(rejected.error).toBeTruthy();
      expect(rejected.rows).toEqual([]);
    }
  });
});
