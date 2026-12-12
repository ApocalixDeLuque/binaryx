import { describe, expect, it } from "vitest";
import {
  evaluateBitwise,
  maskExample,
  parseOperand,
  widths,
  type Base,
  type BitwiseState,
  type Width,
} from "./bitwise";

function calculate(overrides: Partial<BitwiseState>) {
  return evaluateBitwise({ ...maskExample, ...overrides });
}

function decimal(value: number | string) {
  return { base: 10 as const, text: String(value) };
}

function bits(text: string) {
  return { base: 2 as const, text };
}

function unsigned(value: number, width: Width) {
  return value.toString(2).padStart(width, "0");
}

describe("fixed-width bit operations", () => {
  it("solves the editable mask example and accepts mixed bases", () => {
    const expected = {
      a: "10101101",
      b: "00001111",
      binary: "00001101",
      hex: "0D",
      unsigned: "13",
      signed: "13",
    };
    expect(calculate({}).result).toEqual(expected);
    expect(calculate({ a: { base: 16, text: " 0xaD " }, b: bits("0B1111") }).result).toEqual(
      expected,
    );
  });

  it("matches independent truth tables for every pair of four-bit words", () => {
    for (let a = 0; a < 16; a++) {
      const first = unsigned(a, 4);
      const state = { width: 4 as const, a: decimal(a) };
      const inverted = Array.from(first, (bit) => (bit === "0" ? "1" : "0")).join("");
      expect(calculate({ ...state, operation: "NOT", b: bits("invalid") }).result?.binary).toBe(
        inverted,
      );
      for (let b = 0; b < 16; b++) {
        const second = unsigned(b, 4);
        for (const operation of ["AND", "OR", "XOR"] as const) {
          const table = { AND: "0001", OR: "0111", XOR: "0110" }[operation];
          const expected = Array.from(
            first,
            (bit, i) => table[Number(bit) * 2 + Number(second[i])],
          ).join("");
          expect(calculate({ ...state, b: decimal(b), operation }).result?.binary).toBe(expected);
        }
      }
    }
  });

  it.each(widths)(
    "matches string shifts and rotations for %i bits, including full turns",
    (width) => {
      for (const sign of ["0", "1"]) {
        const first = sign + "01001101".repeat(8).slice(0, width - 1);
        for (let n = 0; n <= width * 2 + 1; n++) {
          const shift = Math.min(n, width);
          const turn = n % width;
          const left = first.slice(shift);
          const right = first.slice(0, width - shift);
          const expected = {
            shl: left.padEnd(width, "0"),
            shr: right.padStart(width, "0"),
            sar: right.padStart(width, sign),
            rol: first.slice(turn) + first.slice(0, turn),
            ror: first.slice(width - turn) + first.slice(0, width - turn),
          };
          for (const operation of ["shl", "shr", "sar", "rol", "ror"] as const) {
            const { result } = calculate({ width, operation, a: bits(first), count: String(n) });
            expect(result?.binary).toBe(expected[operation]);
          }
        }
      }
    },
  );

  it("handles 64-bit endpoints and counts without floating point rounding", () => {
    const width = 64;
    const a = decimal("-9223372036854775808");
    const b = decimal("9223372036854775807");
    expect(calculate({ width, operation: "OR", a, b }).result).toMatchObject({
      unsigned: "18446744073709551615",
      signed: "-1",
      hex: "FFFFFFFFFFFFFFFF",
      binary: "1".repeat(width),
    });
    expect(calculate({ width, operation: "NOT", a: b }).result).toMatchObject({
      signed: a.text,
      hex: "8000000000000000",
    });
    expect(
      calculate({ width, operation: "rol", a, count: "9007199254740993" }).result?.unsigned,
    ).toBe("1");
    expect(
      calculate({ width, operation: "shl", a, count: "99999999999999999999" }).result?.unsigned,
    ).toBe("0");
    expect(parseOperand(decimal("18446744073709551615"), width).value?.toString()).toBe(
      "18446744073709551615",
    );
    for (const text of ["18446744073709551616", "-9223372036854775809"]) {
      expect(parseOperand(decimal(text), width).error).toBeTruthy();
    }
  });

  it("preserves zero and rejects out-of-range, fractional and malformed inputs without truncating", () => {
    expect(calculate({ a: decimal("000") }).result?.binary).toBe("00000000");
    expect(calculate({ a: decimal("-128"), operation: "sar" }).result?.signed).toBe("-64");
    const invalid: [Base, string[]][] = [
      [2, ["10 10", "111111111", "0b", "102", "-10"]],
      [10, ["-129", "256", "3.1", "1e1", "+2", "0xff", "1".repeat(10000)]],
      [16, ["0x", "FZ", "0x100", "0x1.1"]],
    ];
    for (const [base, inputs] of invalid) {
      for (const text of inputs) {
        const { first, result } = calculate({ a: { base, text } });
        expect(result).toBeNull();
        expect(first.error).toBeTruthy();
      }
    }
    for (const count of ["-1", "0.5", "1e2", "1".repeat(10000)]) {
      const { other, result } = calculate({ operation: "sar", count });
      expect(result).toBeNull();
      expect(other?.error).toBeTruthy();
    }
    expect(calculate({ b: bits("") }).result).toBeNull();
    expect(calculate({ a: decimal(" ") }).result).toBeNull();
    expect(calculate({ operation: "shl", count: "" }).result).toBeNull();
    expect(calculate({ operation: "shl", count: "0", b: bits("") }).result?.unsigned).toBe("173");
  });
});
