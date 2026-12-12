import { strict as assert } from "node:assert";
import { describe, expect, it } from "vitest";
import {
  addBinary,
  binaryToDecimal,
  boothMultiply,
  decimalToBinary,
  fixedPointMultiply,
  getFormatRange,
  MAX_ARITHMETIC_BITS,
  parseDecimalInput,
  performArithmetic,
} from "./binary-math";
import type { BinaryEncoding, FormatConfig, RoundingMode } from "./types";

function format(integerBits: number, fractionalBits = 0): FormatConfig {
  return {
    totalBits: integerBits + fractionalBits,
    integerBits,
    fractionalBits,
    name: `${integerBits}.${fractionalBits}`,
  };
}

function bits(n: number, width: number) {
  const mod = 2 ** width;
  return (((n % mod) + mod) % mod).toString(2).padStart(width, "0");
}

const int8 = format(8);
const q8 = format(8, 8);

describe("bounded signed conversion", () => {
  it("round-trips every 1–8 bit word in every legal split and reconstructs the stored magnitude", () => {
    for (let width = 1; width <= 8; width++) {
      const limit = 2 ** (width - 1);
      for (let f = 0; f < width; f++) {
        const config = format(width - f, f);
        for (let raw = -limit; raw < limit; raw++) {
          const word = bits(raw, width);
          const value = binaryToDecimal(word, config);
          assert.equal(value.validation.isValid, true);
          assert.equal(value.decimal, raw / 2 ** f);
          assert.equal(value.rawInt, raw);
          assert.equal(value.bin, word);
          assert.equal(value.isNegative, raw < 0);
          assert.equal(value.A1, raw < 0 ? bits(~Math.abs(raw), width) : undefined);
          assert.equal(value.A2, raw < 0 ? word : undefined);

          const { integerDiv, fracMul } = value.tables;
          let integer = Math.floor(Math.abs(value.decimal));
          for (const row of integerDiv) {
            assert.equal(2 * row.quotient + row.remainder, integer);
            integer = row.quotient;
          }
          assert.equal(integer, 0);
          const high = integerDiv
            .map((row) => row.remainder)
            .reverse()
            .join("");
          const low = fracMul.map((row) => row.bit).join("");
          assert.equal(high.padStart(width - f, "0") + low, bits(Math.abs(raw), width));
        }
      }
    }
  });

  it("decodes sign and magnitude, one's complement and two's complement distinctly", () => {
    for (let code = 0; code < 256; code++) {
      const word = bits(code, 8);
      const config = format(4, 4);
      const signed = code >= 128 ? -(code % 128) : code;
      const ones = code >= 128 ? -(255 - code) : code;
      const twos = code >= 128 ? code - 256 : code;
      assert.equal(binaryToDecimal(word, config, "signed").decimal, signed / 16 || 0);
      assert.equal(binaryToDecimal(word, config, "a1").decimal, ones / 16 || 0);
      assert.equal(binaryToDecimal(word, config, "a2").decimal, twos / 16);
    }
    expect(binaryToDecimal("11111111", int8, "a1").bin).toBe("00000000");
    expect(binaryToDecimal("10000000", int8, "signed").bin).toBe("00000000");
    expect(binaryToDecimal("10000000", int8).decimal).toBe(-128);
  });

  it("uses the asymmetric range at 8, 31 and 32 bits, including high fractional precision", () => {
    for (const config of [int8, q8, format(31), format(32), format(16, 16), format(1, 31)]) {
      const scale = 2 ** config.fractionalBits;
      const min = -(2 ** (config.integerBits - 1));
      const max = -min - 1 / scale;
      expect(getFormatRange(config)).toEqual({ min, max, scale });
      const low = "1" + "0".repeat(config.totalBits - 1);
      const high = "0" + "1".repeat(config.totalBits - 1);
      expect(binaryToDecimal(low, config).decimal).toBe(min);
      expect(binaryToDecimal(high, config).decimal).toBe(max);
      expect(decimalToBinary(min, config).bin).toBe(low);
      expect(decimalToBinary(max, config).bin).toBe(high);
      for (const input of [min - 1 / scale, max + 1 / scale]) {
        const invalid = decimalToBinary(input, config);
        expect(invalid.validation.isValid).toBe(false);
        expect(invalid.bin).toBe("");
        expect(() => performArithmetic(invalid, invalid)).toThrow();
        const suggested = invalid.validation.recommendedFormat;
        if (suggested) expect(decimalToBinary(input, suggested).validation.isValid).toBe(true);
      }
    }
    expect(decimalToBinary(128, int8).validation.recommendedFormat).toEqual(format(9));
  });

  it("accepts the exact decimal limits advertised for every supported format", () => {
    for (let width = 1; width <= MAX_ARITHMETIC_BITS; width++) {
      for (let f = 0; f < width; f++) {
        const config = format(width - f, f);
        const { min, max, scale } = getFormatRange(config);
        const maximum = max.toFixed(f);
        assert.equal(parseDecimalInput(maximum, config).rawInt, max * scale);
        assert.equal(parseDecimalInput(String(min), config).rawInt, min * scale);
        assert.ok(decimalToBinary(max + 1 / scale, config).validation.error?.includes(maximum));
      }
    }
  });

  it("quantizes before outlining steps, including rounding into the integer and into zero", () => {
    const rounded = decimalToBinary(-1.999, q8);
    expect(rounded).toMatchObject({
      decimal: -1.999,
      rawInt: -512,
      bin: "1111111000000000",
      A1: "1111110111111111",
      A2: "1111111000000000",
    });
    expect(rounded.tables.integerDiv).toEqual([
      { quotient: 1, remainder: 0 },
      { quotient: 0, remainder: 1 },
    ]);
    expect(rounded.tables.fracMul).toEqual(Array(8).fill({ value: 0, bit: 0 }));
    expect(decimalToBinary(0.625, format(2, 3)).tables.fracMul).toEqual([
      { value: 1.25, bit: 1 },
      { value: 0.5, bit: 0 },
      { value: 1, bit: 1 },
    ]);
    for (const value of [-0, -1 / 512, -0.0001]) {
      const zero = decimalToBinary(value, q8);
      expect(zero.rawInt).toBe(0);
      expect(zero.bin).toBe("0".repeat(16));
      expect(zero.isNegative).toBe(false);
      expect(zero.A1).toBeUndefined();
      expect(zero.A2).toBeUndefined();
    }
  });

  it("validates whole numeric inputs without dropping signs, digits or punctuation", () => {
    const config = format(16, 16);
    const valid: [string, number][] = [
      ["2.5", 2.5],
      ["-3", -3],
      ["1e3", 1000],
      ["12.50", 12.5],
      ["0.123456789", 0.123456789],
      ["  42 ", 42],
      ["007", 7],
      ["-0", 0],
      [".5", 0.5],
      ["5.", 5],
      ["+3", 3],
    ];
    for (const [input, expected] of valid) {
      expect(parseDecimalInput(input, config)).toEqual(decimalToBinary(expected, config));
    }
    for (const input of [
      "1,234.56",
      "",
      "abc",
      "12abc",
      "1.2.3",
      "−3",
      "1 000",
      "0x10",
      "1e",
      "Infinity",
      "1e99999",
      "1e-99999",
      "0".repeat(513),
    ]) {
      expect(() => parseDecimalInput(input, config)).toThrow();
    }
    expect(parseDecimalInput("99999999999999999999", config).validation.isValid).toBe(false);
    expect(parseDecimalInput("2.5", int8).validation.isValid).toBe(false);
    expect(() => parseDecimalInput("127.000000000000001", int8)).toThrow();
    expect(() => parseDecimalInput("1.0000000000000000001", int8)).toThrow();
    expect(() => parseDecimalInput("0.24999999999999999999", format(1, 1))).toThrow();
    expect(parseDecimalInput("0.9999999995343387126922607421875", format(1, 31)).rawInt).toBe(
      2 ** 31 - 1,
    );
  });

  it("rejects malformed or unsafe formats, nonfinite numbers and malformed bit patterns", () => {
    expect(MAX_ARITHMETIC_BITS).toBe(32);
    for (const config of [
      format(0),
      format(0, 8),
      format(9, -1),
      format(32, 1),
      format(2.5, 0.5),
      format(1, Infinity),
      format(NaN),
      { ...int8, totalBits: 9 },
    ]) {
      expect(() => decimalToBinary(0, config)).toThrow();
      expect(() => binaryToDecimal("00000000", config)).toThrow();
    }
    for (const value of [NaN, Infinity, -Infinity]) {
      expect(() => decimalToBinary(value, int8)).toThrow();
      expect(() => fixedPointMultiply(1, value)).toThrow();
    }
    for (const input of ["", "0000000x", "1111111\n", "0000000 ", "0b000000", "0".repeat(33)]) {
      expect(() => binaryToDecimal(input, int8)).toThrow();
      expect(() => addBinary("1", input)).toThrow();
    }
    expect(() => binaryToDecimal("00000000", int8, "bad" as BinaryEncoding)).toThrow();
  });
});

describe("signed addition", () => {
  it("checks the sum, every carry and all flags for every 1–8 bit operand pair", () => {
    for (let width = 1; width <= 8; width++) {
      const limit = 2 ** (width - 1);
      const f = Math.floor(width / 2);
      const config = format(width - f, f);
      const values = Array.from({ length: limit * 2 }, (_, code) =>
        binaryToDecimal(bits(code, width), config),
      );
      for (const left of values) {
        for (const right of values) {
          const a = left.rawInt;
          const b = right.rawInt;
          const sum = a + b;
          const wrapped = sum < -limit ? sum + 2 * limit : sum >= limit ? sum - 2 * limit : sum;
          const unsignedA = a < 0 ? a + 2 * limit : a;
          const unsignedB = b < 0 ? b + 2 * limit : b;
          let carries = "";
          for (let base = 2; base <= 2 * limit; base *= 2) {
            carries = ((unsignedA % base) + (unsignedB % base) >= base ? "1" : "0") + carries;
          }
          const { result, resultDecimal, carryMap, flags } = performArithmetic(left, right);
          assert.equal(result, bits(sum, width));
          assert.equal(resultDecimal, wrapped / 2 ** f);
          assert.equal(carryMap, carries);
          assert.equal(flags.carryMap, carries);
          assert.equal(flags.Z, wrapped === 0);
          assert.equal(flags.N, wrapped < 0);
          assert.equal(flags.C, unsignedA + unsignedB >= 2 * limit);
          assert.equal(flags.V, wrapped !== sum);
          assert.equal(flags.overflow, wrapped !== sum);
          assert.equal(flags.saturated, false);
        }
      }
    }
  });

  it("separates unsigned carry from signed overflow up to 32 bits", () => {
    expect(addBinary("1111", "1")).toMatchObject({
      result: "0000",
      carryMap: "1111",
      flags: { Z: true, N: false, C: true, V: false, overflow: false },
    });
    expect(performArithmetic(decimalToBinary(45, int8), decimalToBinary(88, int8))).toEqual({
      result: "10000101",
      resultDecimal: -123,
      carryMap: "01111000",
      flags: {
        Z: false,
        N: true,
        C: false,
        V: true,
        overflow: true,
        saturated: false,
        carryMap: "01111000",
      },
    });
    for (const config of [format(31), format(32), format(16, 16), format(1, 31)]) {
      const { min, max, scale } = getFormatRange(config);
      const low = decimalToBinary(min, config);
      const high = decimalToBinary(max, config);
      expect(performArithmetic(high, decimalToBinary(1 / scale, config))).toMatchObject({
        resultDecimal: min,
        flags: { N: true, C: false, V: true },
      });
      expect(performArithmetic(low, decimalToBinary(-1 / scale, config))).toMatchObject({
        resultDecimal: max,
        flags: { N: false, C: true, V: true },
      });
      expect(performArithmetic(low, high).resultDecimal).toBe(-1 / scale);
    }
  });

  it("adds already-quantized operands and rejects inconsistent or stale values", () => {
    const a = decimalToBinary(14.017, q8);
    const b = decimalToBinary(21.041, q8);
    expect(performArithmetic(a, b).resultDecimal).toBe((3588 + 5386) / 256);
    for (const invalid of [
      decimalToBinary(0, int8),
      decimalToBinary(0, format(12, 4)),
      decimalToBinary(128, q8),
      { ...b, bin: a.bin },
      { ...b, rawInt: a.rawInt },
      { ...b, isNegative: true },
      { ...b, decimal: NaN },
      { ...b, decimal: a.decimal },
      { ...b, validation: { isValid: false } },
    ]) {
      expect(() => performArithmetic(a, invalid)).toThrow();
    }
    const config = format(8);
    const snapshot = decimalToBinary(3, config);
    config.integerBits = 4;
    expect(snapshot.format).toEqual(int8);
  });
});

describe("radix-2 Booth", () => {
  it("matches integer multiplication and independently replays every register for all 1–8 bit pairs", () => {
    for (let width = 1; width <= 8; width++) {
      const mod = 2 ** width;
      for (let a = -mod / 2; a < mod / 2; a++) {
        for (let b = -mod / 2; b < mod / 2; b++) {
          const { result, bin, steps } = boothMultiply(a, b, width);
          assert.equal(result, a * b || 0);
          assert.equal(bin, bits(a * b, width * 2));
          assert.equal(steps.length, width);
          let combined = a < 0 ? mod + a : a;
          let previous = 0;
          for (const [index, step] of steps.entries()) {
            const low = Math.abs(combined % 2);
            const delta = previous - low;
            combined = Math.floor((combined + delta * b * mod) / 2);
            assert.equal(step.i, index + 1);
            assert.equal(step.Q0, low);
            assert.equal(step.Qm1, previous);
            assert.equal(step.operation, delta === 0 ? "none" : delta === 1 ? "A=A+M" : "A=A-M");
            assert.equal(step.Qm1_new, low);
            assert.equal(step.A, bits(Math.floor(combined / mod), width));
            assert.equal(step.Q, bits(combined, width));
            previous = low;
          }
          assert.equal(combined, result);
          assert.equal(steps[width - 1].A + steps[width - 1].Q, bin);
        }
      }
    }
  });

  it("keeps the 8-bit default and returns exact, serializable 64-bit products", () => {
    expect(boothMultiply(-18, 54)).toMatchObject({ result: -972, bin: "1111110000110100" });
    expect(boothMultiply(-128, -128).result).toBe(16384);
    expect(boothMultiply(32767, -32768, 16).result).toBe(-1073709056);
    for (const a of [-(2 ** 31), -1, 0, 2 ** 31 - 1]) {
      for (const b of [-(2 ** 31), -1, 0, 2 ** 31 - 1]) {
        const product = BigInt(a) * BigInt(b);
        const result = boothMultiply(a, b, 32);
        expect(BigInt(result.result)).toBe(product);
        expect(result.bin).toHaveLength(64);
        expect(BigInt.asIntN(64, BigInt("0b" + result.bin))).toBe(product);
        expect(result.steps[31].A + result.steps[31].Q).toBe(result.bin);
        expect(JSON.parse(JSON.stringify(result)).result).toBe(result.result);
      }
    }
  });

  it("refuses nonintegers, unrepresentable inputs and unbounded iteration counts", () => {
    for (const value of [-129, 128, 0.25, NaN, Infinity]) {
      expect(() => boothMultiply(value, 0)).toThrow();
      expect(() => boothMultiply(0, value)).toThrow();
    }
    for (const width of [0, 2.5, NaN, 33, Infinity]) {
      expect(() => boothMultiply(0, 0, width)).toThrow();
    }
  });
});

describe("fixed-point multiplication", () => {
  it("matches exact small-number arithmetic across every 2–6 bit split, pair and rounding mode", () => {
    const reference = {
      nearest: Math.round,
      trunc: Math.trunc,
      floor: Math.floor,
      "half-away": (n: number) => Math.sign(n) * Math.round(Math.abs(n)),
    } satisfies Record<RoundingMode, (n: number) => number>;
    for (let width = 2; width <= 6; width++) {
      const limit = 2 ** (width - 1);
      for (let f = 1; f < width; f++) {
        const config = format(width - f, f);
        const scale = 2 ** f;
        for (const mode of Object.keys(reference) as RoundingMode[]) {
          for (let a = -limit; a < limit; a++) {
            for (let b = -limit; b < limit; b++) {
              const product = a * b || 0;
              const rounded = reference[mode](product / scale) || 0;
              const clamped = Math.min(limit - 1, Math.max(-limit, rounded));
              const step = fixedPointMultiply(a / scale, b / scale, mode, config);
              assert.equal(step.Af, a);
              assert.equal(step.Bf, b);
              assert.equal(step.product32, product);
              assert.equal(step.productExact, String(product));
              assert.equal(step.productBin, bits(product, width * 2));
              assert.equal(step.roundedExact, String(rounded));
              assert.equal(step.saturated, clamped !== rounded);
              assert.equal(step.shifted, clamped);
              assert.equal(step.bin, bits(clamped, width));
              assert.equal(step.resultDecimal, clamped / scale);
            }
          }
        }
      }
    }
  });

  it("preserves the Q8.8 default, quantizes inputs once, and treats negative ties explicitly", () => {
    const example = fixedPointMultiply(-0.537, 25.147);
    expect(example.Af).toBe(decimalToBinary(-0.537, q8).rawInt);
    expect(example.Bf).toBe(decimalToBinary(25.147, q8).rawInt);
    expect(example.product32).toBe(-137 * 6438);
    expect(example.shifted).toBe(Math.round(example.product32 / 256));
    const modes: RoundingMode[] = ["nearest", "half-away", "trunc", "floor"];
    expect(modes.map((m) => fixedPointMultiply(-0.5, 3 / 256, m).shifted)).toEqual([
      -1, -2, -1, -2,
    ]);
    expect(modes.map((m) => fixedPointMultiply(0.5, 3 / 256, m).shifted)).toEqual([2, 2, 1, 1]);
    expect(modes.map((m) => fixedPointMultiply(-0.5, 1 / 256, m).shifted)).toEqual([0, -1, 0, -1]);
    expect(fixedPointMultiply(-128, -128)).toMatchObject({
      roundedExact: "4194304",
      shifted: 32767,
      bin: "0111111111111111",
      saturated: true,
    });
    expect(fixedPointMultiply(-128, 2)).toMatchObject({
      roundedExact: "-65536",
      shifted: -32768,
      bin: "1000000000000000",
      saturated: true,
    });
    expect(fixedPointMultiply(-128, 1).saturated).toBe(false);
  });

  it("retains the low product bits that decide rounding on either side of a 64-bit tie", () => {
    const config = format(1, 31);
    const scale = 2 ** 31;
    const a = (scale - 1) / scale;
    const below = fixedPointMultiply(a, (2 ** 30 + 1) / scale, "nearest", config);
    expect(below).toMatchObject({
      productExact: "2305843010287435775",
      product32: "2305843010287435775",
      shifted: 2 ** 30,
    });
    const negative = fixedPointMultiply(-a, (2 ** 30 - 1) / scale, "nearest", config);
    expect(negative).toMatchObject({ productExact: "-2305843005992468481", shifted: -1073741823 });
    expect(negative.productBin).toHaveLength(64);
    expect(BigInt.asIntN(64, BigInt("0b" + negative.productBin)).toString()).toBe(
      negative.productExact,
    );
    expect(JSON.parse(JSON.stringify(negative))).toEqual(negative);
    const wide = fixedPointMultiply(-32768, -32768, "floor", format(16, 16));
    expect(wide).toMatchObject({
      productExact: "4611686018427387904",
      roundedExact: "70368744177664",
      saturated: true,
      shifted: 2147483647,
      resultDecimal: 32768 - 1 / 65536,
    });
  });

  it("distinguishes unencodable operands from legitimate product saturation", () => {
    for (const n of [128, -128.01, 127.999, 1e30]) {
      expect(() => fixedPointMultiply(n, 1)).toThrow();
      expect(() => fixedPointMultiply(1, n)).toThrow();
    }
    expect(() => fixedPointMultiply(1, 1, "bad" as RoundingMode)).toThrow();
    expect(() => fixedPointMultiply(1, 1, "nearest", int8)).toThrow();
    expect(() => fixedPointMultiply(0, 0, "nearest", format(17, 16))).toThrow();
  });
});
