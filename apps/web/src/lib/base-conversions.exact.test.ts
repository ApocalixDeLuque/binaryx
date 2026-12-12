import BigNumber from "bignumber.js";
import { describe, expect, it } from "vitest";
import {
  MAX_CONVERSION_BITS,
  MAX_CONVERSION_DIGITS,
  binaryToDecimal,
  binaryToHexadecimal,
  binaryToOctal,
  calculateMinBits,
  calculateTwosComplement,
  cleanFormattedValue,
  convertBetweenBases,
  decimalToBinary,
  decimalToHexadecimal,
  decimalToOctal,
  formatDecimalOutput,
  formatDisplayValue,
  formatWithGrouping,
  hexadecimalToBinary,
  hexadecimalToDecimal,
  hexadecimalToOctal,
  octalToBinary,
  octalToDecimal,
  octalToHexadecimal,
  validateBinaryInput,
  validateDecimalInput,
} from "./base-conversions";
import type { BaseType, ConversionResult } from "./base-conversions";
import { validateInput } from "./utils/calculation-helpers";

const radices = { binary: 2, octal: 8, decimal: 10, hexadecimal: 16 } as const;
const bases = Object.keys(radices) as BaseType[];
const pairs = bases.flatMap((from) =>
  bases.filter((to) => from !== to).map((to) => ({ from, to })),
);
const zero = BigInt(0);
const one = BigInt(1);
const two = BigInt(2);

function convert(input: string, from: BaseType, to: BaseType) {
  return convertBetweenBases(input, from, to, undefined, false);
}

// Evaluate an arbitrary string by Horner's rule. This oracle never uses the
// converters, their parser or their digit grouping and rounding helpers.
function rational(input: string, base: BaseType) {
  const radix = BigInt(radices[base]);
  const [whole, fraction = ""] = input.replace(/^-/, "").split(".");
  let numerator = zero;
  let denominator = one;
  for (const digit of whole + fraction) {
    const value = "0123456789ABCDEF".indexOf(digit);
    if (value < 0 || value >= radices[base]) throw new Error("Unexpected digit: " + digit);
    numerator = numerator * radix + BigInt(value);
  }
  for (let i = 0; i < fraction.length; i++) denominator *= radix;
  return { numerator: input.startsWith("-") ? -numerator : numerator, denominator };
}

function assertConversion(input: string, from: BaseType, to: BaseType, result: ConversionResult) {
  const { numerator, denominator } = rational(input, from);
  const raw = result.unsignedResult ?? result.output;
  const actual = rational(raw, to);
  const error = actual.numerator * denominator - numerator * actual.denominator;
  if (from === "decimal" || to === "decimal") {
    let scale = one;
    for (let i = 0; i < 20; i++) scale *= BigInt(radices[to]);
    const distance = (error < zero ? -error : error) * two * scale;
    const bound = denominator * actual.denominator;
    expect(distance <= bound).toBe(true);
    // Exactly half an ulp goes away from zero in every supported radix.
    if (distance === bound) expect(error < zero === numerator < zero).toBe(true);
    if (input.includes(".") && to === "decimal") expect(raw).toMatch(/\.\d{20}$/);
    if (from === "decimal") expect(raw.split(".")[1]?.length ?? 0).toBeLessThanOrEqual(20);
  } else {
    expect(error).toBe(zero);
  }
  expect(raw).not.toMatch(/^-0+(?:\.0+)?$/);
  expect(result.steps.length).toBeGreaterThan(0);
  expect(result.steps.every((step, i) => step.step === i + 1)).toBe(true);
  expect(cleanFormattedValue(formatWithGrouping(raw, to))).toBe(raw);
  expect(cleanFormattedValue(formatDisplayValue(raw, to))).toBe(raw);
}

function deterministicDigits(seed: number) {
  let state = seed;
  return (length: number, radix: number) =>
    Array.from({ length }, () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return ((state >>> 12) % radix).toString(radix).toUpperCase();
    }).join("");
}

describe("exact values across all twelve conversion directions", () => {
  for (const { from, to } of pairs) {
    it(`${from} → ${to} preserves integers and rounds fractions only at the destination`, () => {
      const digits = deterministicDigits(0x12122026 + radices[from] + radices[to]);
      for (let i = 0; i < 48; i++) {
        const whole = digits(1 + ((i * 13) % 87), radices[from]);
        const fraction = i % 3 ? "." + digits(1 + ((i * 37) % 108), radices[from]) : "";
        const input = (i % 2 ? "-" : "") + whole + fraction;
        const result = convert(input, from, to);
        assertConversion(input, from, to, result);
        const grouped = convertBetweenBases(input, from, to);
        expect(cleanFormattedValue(grouped.output)).toBe(result.output);
        expect(grouped.unsignedResult).toBe(result.unsignedResult);
      }
    });
  }

  it("does not round through decimal when the low octal digit is beyond decimal precision", () => {
    const octal = "0." + "0".repeat(26) + "1";
    const hex = "0." + "0".repeat(20) + "8";
    expect(octalToHexadecimal(octal).output).toBe(hex);
    expect(hexadecimalToOctal(hex).output).toBe(octal);
    expect(octalToHexadecimal("-17.4").steps.map((step) => step.operation)).toContain("bin→hex");
    expect(hexadecimalToBinary("002a.c").output).toBe("0000000000101010.11");
    expect(octalToBinary("007.4").output).toBe("111.1");
    expect(binaryToHexadecimal("101.00001").output).toBe("5.08");
    expect(binaryToOctal("-101.00001").output).toBe("-5.02");
  });

  it("keeps every bit in enormous integers, including fractional inputs beyond Number range", () => {
    const binary = "1" + "0".repeat(1200) + "1";
    const integer = BigInt("0b" + binary);
    const decimal = integer.toString();
    expect(decimalToBinary(new BigNumber(decimal)).output).toBe(binary);
    expect(binaryToDecimal(binary + ".1").output).toBe(decimal + ".50000000000000000000");
    expect(octalToDecimal(integer.toString(8) + ".4").output).toBe(
      decimal + ".50000000000000000000",
    );
    expect(hexadecimalToDecimal(integer.toString(16) + ".8").output).toBe(
      decimal + ".50000000000000000000",
    );
    expect(decimalToHexadecimal(decimal + ".25").output).toBe(
      integer.toString(16).toUpperCase() + ".4",
    );
  });
});

describe("signed words and byte order", () => {
  it("keeps signed decoding independent from the default unsigned result", () => {
    expect(binaryToDecimal("1111 1111")).toMatchObject({
      output: "255",
      unsignedResult: "255",
      signedResult: "-1",
      canUseTwosComplement: true,
    });
    expect(hexadecimalToDecimal("8")).toMatchObject({ output: "8", signedResult: "-8" });
    expect(hexadecimalToDecimal("ff ec")).toMatchObject({ output: "65516", signedResult: "-20" });
    expect(hexadecimalToDecimal("0FF").canUseTwosComplement).toBe(false);
    expect(binaryToDecimal("0111").canUseTwosComplement).toBe(false);
    expect(calculateTwosComplement("1")).toEqual({ unsigned: "1", signed: "-1" });
    expect(calculateTwosComplement("-101")).toEqual({ unsigned: "-5", signed: "-5" });
    expect(shiftedWidth("1111 1111", 8).bitLengthWarning).toBeUndefined();
    expect(shiftedWidth("-1111 1111", 8).output).toBe("-255");
    expect(shiftedWidth("-1111 1111", 8).bitLengthWarning).toBeUndefined();
    expect(shiftedWidth("1111 1111", 12)).toMatchObject({ output: "-1", unsignedResult: "255" });
    expect(shiftedWidth("1111 1111", 12).bitLengthWarning).toContain("8 bits");
  });

  function shiftedWidth(input: string, bits: number) {
    return convertBetweenBases(input, "binary", "decimal", undefined, false, undefined, bits);
  }

  it("applies C2 only to eligible integer pairs", () => {
    for (const result of [
      decimalToBinary("-1.25"),
      decimalToHexadecimal("-1.25"),
      decimalToOctal(-42),
      decimalToBinary(42),
      decimalToHexadecimal(42),
      hexadecimalToDecimal("-F"),
      binaryToDecimal("-11", 2),
      binaryToDecimal("1.1", 2),
      hexadecimalToDecimal("F.0"),
      octalToDecimal("77"),
      binaryToOctal("-101"),
      hexadecimalToBinary("F"),
    ]) {
      expect(result.canUseTwosComplement).toBe(false);
      expect(result.twosComplementHex).toBeUndefined();
      expect(result.signedSteps).toBeUndefined();
    }
    expect(decimalToBinary("-1.25").output).toBe("-1.01");
    expect(binaryToDecimal("1.1", 2).output).toBe("1.50000000000000000000");
  });

  it("handles every small signed word, including the most negative value", () => {
    for (let n = -512; n < 0; n++) {
      const encoded = decimalToBinary(n, 10);
      const bits = (1024 + n).toString(2);
      expect(encoded.output).toBe(bits);
      expect(encoded.unsignedResult).toBe(n.toString(2));
      expect(encoded.signedSteps?.at(-1)?.output).toBe(bits);
      const decoded = binaryToDecimal(bits, 10);
      expect(decoded.output).toBe(String(n));
      expect(decoded.signedSteps?.at(-1)?.output).toBe(String(n));
    }
  });

  it("derives signed widths without floating-point logarithms or phantom sign bits", () => {
    expect(calculateMinBits(0)).toBe(1);
    expect(calculateMinBits(-1)).toBe(1);
    expect(calculateMinBits(1)).toBe(2);
    for (const exponent of [7, 8, 15, 31, 53, 63, 127, 255, 1023, 2047]) {
      const edge = one << BigInt(exponent);
      expect(calculateMinBits(-edge)).toBe(exponent + 1);
      expect(calculateMinBits(-edge - one)).toBe(exponent + 2);
      expect(calculateMinBits(edge)).toBe(exponent + 2);
      expect(decimalToBinary((-edge).toString()).output).toBe("1" + "0".repeat(exponent));
      expect(decimalToBinary((-edge - one).toString()).output.length).toBe(exponent + 2);
      expect(
        decimalToBinary((edge - one).toString(), exponent + 1).bitLengthWarning,
      ).toBeUndefined();
    }
    expect(decimalToBinary(255, 8).bitLengthWarning).toBeUndefined();
    expect(decimalToBinary(-128, 8).bitLengthWarning).toBeUndefined();
    expect(decimalToBinary(-129, 8).bitLengthWarning).toContain("9 bits");
    expect(decimalToBinary(-129, 8).output).toBe("101111111");
  });

  it("round-trips the documented hexadecimal words at minimum power-of-two byte widths", () => {
    for (const [decimal, hex] of [
      ["-20", "FFEC"],
      ["-276", "FEEC"],
      ["-2076", "F7E4"],
      ["-9999", "D8F1"],
      ["-999999", "FFF0BDC1"],
      ["-32768", "8000"],
      ["-32769", "FFFF7FFF"],
      ["-2147483648", "80000000"],
      ["-2147483649", "FFFFFFFF7FFFFFFF"],
      ["-9223372036854775808", "8000000000000000"],
      ["-9223372036854775809", "FFFFFFFFFFFFFFFF7FFFFFFFFFFFFFFF"],
    ]) {
      const result = decimalToHexadecimal(decimal);
      expect(result.twosComplementHex).toBe(hex);
      expect(result.signedSteps?.at(-1)?.output).toBe(hex);
      expect(result.endianness?.bigEndian.join("")).toBe(hex);
      expect(result.endianness?.littleEndian).toEqual(hex.match(/../g)?.reverse());
      expect(hexadecimalToDecimal(hex).signedResult).toBe(decimal);
    }
    expect(decimalToHexadecimal(-999999).endianness?.littleEndian).toEqual([
      "C1",
      "BD",
      "F0",
      "FF",
    ]);
    expect(decimalToHexadecimal(-32768).endianness?.littleEndian).toEqual(["00", "80"]);
  });
});

describe("rounding and exact step evidence", () => {
  it("rounds exact ties up and keeps values a tiny amount below the tie down", () => {
    for (const [base, width] of [
      ["binary", 1],
      ["octal", 3],
      ["hexadecimal", 4],
    ] as const) {
      const exponent = 20 * width + 1;
      let coefficient = one;
      for (let i = 0; i < exponent; i++) coefficient *= BigInt(5);
      const digits = coefficient.toString().padStart(exponent, "0");
      const below = (coefficient - one).toString().padStart(exponent, "0") + "9".repeat(72);
      const tie = convert("0." + digits, "decimal", base);
      const low = convert("0." + below, "decimal", base);
      expect(tie.output).toBe("0." + "0".repeat(19) + "1");
      expect(tie.rounding).toEqual({
        precision: 20,
        nextDigit: radices[base] / 2,
        roundedUp: true,
      });
      expect(tie.fractionalSteps).toHaveLength(21);
      expect(low.output).toBe("0." + "0".repeat(20));
      expect(low.rounding?.roundedUp).toBe(false);
      expect(low.flags?.zero).toBe(true);
      expect(convert("-0." + digits, "decimal", base).output).toBe("-" + tie.output);
      expect(convert("-0." + below, "decimal", base).output).toBe(low.output);
      const carry = convert("9007199254740991." + "9".repeat(100), "decimal", base);
      expect(carry.output).toBe(
        (one << BigInt(53)).toString(radices[base]).toUpperCase() + "." + "0".repeat(20),
      );
      expect(carry.steps.at(-1)?.output).toBe(carry.output);
    }
  });

  it("rounds to 20 decimal places once, even near a tie more than 50 digits away", () => {
    const tie = "0." + "0".repeat(20) + "1";
    const justBelow = "0." + "0".repeat(21) + "1".repeat(220);
    expect(binaryToDecimal(tie).output).toBe("0.00000047683715820313");
    expect(binaryToDecimal(justBelow).output).toBe("0.00000047683715820312");
    expect(binaryToDecimal("-" + justBelow).output).toBe("-0.00000047683715820312");
    expect(binaryToDecimal("1." + "1".repeat(100)).output).toBe("2." + "0".repeat(20));
    expect(hexadecimalToDecimal("0." + "0".repeat(70) + "1").rounding?.roundedUp).toBe(false);
  });

  it("reports exact quotients, remainders and fractional products instead of display approximations", () => {
    const decimal = "9007199254740993123456789.999999999999999999999999999999999";
    for (const base of ["binary", "octal", "hexadecimal"] as const) {
      const result = convert(decimal, "decimal", base);
      const radix = radices[base];
      const original = decimal.split(".")[0];
      let value = BigInt(original);
      for (const [index, row] of (result.integerSteps ?? []).entries()) {
        expect(row.quotient.toString()).toBe(value.toString());
        expect(row.remainder).toBe(Number(value % BigInt(radix)));
        expect(result.steps[index].input).toBe(value.toString());
        value /= BigInt(radix);
        expect(result.steps[index].output).toBe(value.toString());
        expect(result.steps[index].remainder).toBe(row.remainder.toString(radix).toUpperCase());
      }
      expect(value).toBe(zero);
      expect(result.fractionalSteps?.[0].exactValue).toBe("0." + decimal.split(".")[1]);
      expect(result.fractionalSteps?.[1].exactValue).toBe(
        new BigNumber("0." + decimal.split(".")[1]).times(radix).toFixed(),
      );
      expect(result.fractionalSteps?.[1].bit).toBe(radix - 1);
    }
  });

  it("keeps exact positional contributions without exponential notation", () => {
    const hex = "A" + "0".repeat(96) + ".8" + "0".repeat(50) + "1";
    const result = hexadecimalToDecimal(hex);
    const integer = BigInt("0x" + hex.split(".")[0]);
    expect(result.steps[96].output).toBe(integer.toString());
    expect(result.steps[97].output).toBe("0.5");
    const fractional = result.steps.find((step) => step.operation === "× 16^-52");
    expect(fractional?.output).toMatch(/^0\.0+\d+$/);
    expect(result.steps.at(-1)?.output).toBe(result.output);
    expect(result.steps.every((step) => !/[eE]|Infinity|NaN/.test(step.output))).toBe(true);
  });
});

describe("validation, formatting and work limits", () => {
  it("rejects malformed input through both the dispatcher and direct converters", () => {
    for (const from of bases) {
      const invalidDigit = { binary: "2", octal: "8", decimal: "A", hexadecimal: "G" }[from];
      const invalid = [
        "",
        " ",
        "-",
        "- 1",
        "1-",
        "--1",
        "+3",
        "−3",
        ".1",
        "1.",
        "1..1",
        "1.0.1",
        "0x10",
        "1,0",
        "1  .1",
        "1. 1",
        "Infinity",
        "NaN",
        "1_0",
        "1" + invalidDigit,
      ];
      for (const input of invalid) {
        expect(validateInput(input, from)).toBe(false);
        for (const to of bases.filter((base) => base !== from)) {
          expect(() => convert(input, from, to)).toThrow();
        }
      }
    }
    for (const fn of [decimalToBinary, decimalToOctal, decimalToHexadecimal]) {
      for (const bad of [
        NaN,
        Infinity,
        -Infinity,
        new BigNumber("NaN"),
        new BigNumber("1e+1000000"),
        new BigNumber("1e-1000000"),
        "1e3",
        "1 000",
        "1,23.45",
        "12abc",
      ]) {
        expect(() => fn(bad)).toThrow();
      }
    }
    for (const fn of [
      binaryToOctal,
      binaryToDecimal,
      binaryToHexadecimal,
      octalToBinary,
      octalToDecimal,
      octalToHexadecimal,
      hexadecimalToBinary,
      hexadecimalToDecimal,
      hexadecimalToOctal,
    ]) {
      expect(() => fn("1G")).toThrow();
      expect(() => fn("")).toThrow();
    }
    expect(() => convert("1", "binary", "binary")).toThrow();
    expect(() => convert("1", "decimal", "bogus" as BaseType)).toThrow();
    expect(() => convert("1", "constructor" as BaseType, "decimal")).toThrow();
  });

  it("preserves accepted grouped values, explicit minus, outer whitespace and leading zeros", () => {
    expect(validateBinaryInput("  -10 10.01 10 ")).toEqual({ isValid: true });
    expect(validateDecimalInput("-1,234.56")).toEqual({ isValid: true });
    expect(validateDecimalInput("12,34").isValid).toBe(false);
    expect(decimalToBinary(" 007 ").output).toBe("00000111");
    expect(decimalToBinary("1,234.5").output).toBe("10011010010.1");
    expect(decimalToBinary("12.50").input).toBe("12.50");
    expect(octalToDecimal("1 234.5").output).toBe("668.62500000000000000000");
    expect(hexadecimalToDecimal("0F FE.8").output).toBe("4094.50000000000000000000");
    for (const { from, to } of pairs) {
      for (const input of ["-0", "-000.00", "0.00"]) {
        const result = convert(input, from, to);
        expect(result.isNegative).toBe(false);
        expect(result.output.startsWith("-")).toBe(false);
        expect(result.canUseTwosComplement).toBe(false);
        expect(result.flags?.zero).toBe(true);
      }
    }
  });

  it("groups outward from the point and formats tiny numbers without precision loss", () => {
    expect(formatWithGrouping("-1234567.1234567", "decimal")).toBe("-1,234,567.1234567");
    expect(formatWithGrouping("-10011.001100", "binary")).toBe("-1 0011.0011 00");
    expect(formatWithGrouping("-12345.12345", "octal")).toBe("-12 345.123 45");
    expect(formatWithGrouping("-ABCDE.12345", "hexadecimal")).toBe("-A BCDE.1234 5");
    expect(formatDisplayValue("-ABCDE.12345", "hexadecimal")).toBe("-A BC DE.12 34 5");
    expect(formatWithGrouping("1,234.56", "decimal")).toBe("1,234.56");
    expect(formatDecimalOutput(1.23456789e-17)).toBe("0.0000000000000000123456789");
    expect(formatDecimalOutput(1e25)).toBe("1" + "0".repeat(25));
    expect(formatDecimalOutput(BigInt("9007199254740993"))).toBe("9007199254740993");
    expect(() => formatDecimalOutput(Infinity)).toThrow();
  });

  it("bounds input, width, and detailed steps independently of numeric magnitude", () => {
    for (const width of [0, -1, 1.5, NaN, Infinity, MAX_CONVERSION_BITS + 1]) {
      expect(() => decimalToBinary(1, width)).toThrow();
      expect(() => binaryToDecimal("1", width)).toThrow();
    }
    expect(decimalToBinary(-1, MAX_CONVERSION_BITS).output).toBe("1".repeat(MAX_CONVERSION_BITS));
    const maximum = (one << BigInt(16384)) - one;
    for (const { from, to } of pairs) {
      const legacy = "1".repeat(from === "binary" ? MAX_CONVERSION_BITS : MAX_CONVERSION_DIGITS);
      const largest = maximum.toString(radices[from]).toUpperCase();
      const overflow = (maximum + one).toString(radices[from]);
      expect(() => convert("0" + largest, from, to)).toThrow();
      expect(() => convert(overflow, from, to)).toThrow();
      expect(() => convert(largest + ".1", from, to)).toThrow();
      for (const input of [legacy, largest]) {
        const result = convert(input, from, to);
        expect(result.stepsTruncated).toBe(true);
        expect(result.steps).toHaveLength(1);
        expect(result.steps[0].output).toBe(result.unsignedResult);
        expect(result.output).not.toMatch(/Infinity|NaN|e[+-]/);
        if (input === largest)
          expect(result.output).toBe(maximum.toString(radices[to]).toUpperCase());
      }
    }
    expect(decimalToBinary(new BigNumber(maximum.toString())).output).toBe("1".repeat(16384));
    expect(() => decimalToBinary(new BigNumber((maximum + one).toString()))).toThrow();
    expect(() => calculateMinBits(maximum + one)).toThrow();
  });

  it("bounds raw text and fractional work even with redundant zeros", () => {
    const limits = { binary: 16464, octal: 5489, decimal: 4953, hexadecimal: 4116 };
    for (const base of bases) {
      const limit = limits[base];
      expect(validateInput("0." + "0".repeat(limit), base)).toBe(false);
      expect(validateInput(" ".repeat(2 * limit + 2) + "0", base)).toBe(false);
    }
    expect(validateBinaryInput("0." + "0".repeat(16383) + "1").isValid).toBe(false);
    expect(validateInput("0." + "0".repeat(4095) + "1", "hexadecimal")).toBe(false);
    expect(validateInput("0." + "0".repeat(5461) + "1", "octal")).toBe(false);
    expect(validateDecimalInput("0." + "9".repeat(4952)).isValid).toBe(true);
  });
});
