import { describe, expect, it } from "vitest";
import {
  answer,
  calculateConversion,
  defaultConversion,
  swapConversion,
  type ConversionState,
} from "@/components/conversion-state";
import { verifyConversion } from "@/components/results/verification";
import { formatWithGrouping } from "@/lib/base-conversions";

const maximum = (BigInt(1) << BigInt(16384)) - BigInt(1);

function calculate(state: ConversionState) {
  const { result, error } = calculateConversion(state);
  if (!result) throw new Error(error);
  return result;
}

function checkSwap(state: ConversionState, expected: string, rounded = false) {
  const result = calculate(state);
  expect(answer(result, state.signed)).toBe(expected);
  const check = verifyConversion(result, state.signed);
  expect(check).toMatchObject({ matches: !rounded, rounded });
  const swapped = swapConversion(state, result);
  expect(swapped.input).toBe(expected);
  const reverse = calculate(swapped);
  expect(answer(reverse, swapped.signed)).toBe(check?.value);
  expect(verifyConversion(reverse, swapped.signed)).not.toBeNull();
  return reverse;
}

describe("full-width checks and swaps", () => {
  it("keeps the maximum integer in all twelve directions, including grouped inputs", () => {
    const words = {
      binary: "1".repeat(16384),
      hexadecimal: "F".repeat(4096),
      octal: "1" + "7".repeat(5461),
      decimal: maximum.toString(),
    };
    const bases = Object.keys(words) as (keyof typeof words)[];
    for (const from of bases) {
      for (const to of bases) {
        if (from === to) continue;
        const input = formatWithGrouping(words[from], from);
        const reverse = checkSwap(defaultConversion(from, to, input), words[to]);
        expect(reverse.unsignedResult).toBe(words[from]);
      }
    }
  });

  it("preserves the signed endpoint and an explicit minus beyond the signed range", () => {
    const endpoint = -(BigInt(1) << BigInt(16383));
    for (const base of ["binary", "hexadecimal"] as const) {
      const word = base === "binary" ? "1" + "0".repeat(16383) : "8" + "0".repeat(4095);
      const negative = "-" + maximum.toString(base === "binary" ? 2 : 16).toUpperCase();
      const signed = { ...defaultConversion(base, "decimal", word), signed: true };
      const encoded = checkSwap(signed, endpoint.toString());
      expect(answer(encoded, true)).toBe(word);
      const ordinary = checkSwap(defaultConversion(base, "decimal", negative), "-" + maximum);
      expect(ordinary.canUseTwosComplement).toBe(false);
      expect(ordinary.output).toBe(negative);
    }
  });

  it("allows padding on both sides of the point and 20 printed decimal places", () => {
    const whole = "1".repeat(16383);
    const input = "-" + whole + ".1";
    const decimal = "-" + (maximum >> BigInt(1)) + ".5" + "0".repeat(19);
    const hex = "-7" + "F".repeat(4095) + ".8";
    checkSwap(defaultConversion("binary", "decimal", input), decimal);
    const expanded = checkSwap(defaultConversion("binary", "hexadecimal", input), hex);
    expect(expanded.output).toBe("-0" + whole + ".1");
    const tiny = "0." + "0".repeat(16382) + "1";
    checkSwap(defaultConversion("binary", "hexadecimal", tiny), "0." + "0".repeat(4095) + "2");
    checkSwap(defaultConversion("binary", "octal", tiny), "0." + "0".repeat(5460) + "1");
  });

  it("distinguishes a rounded inverse from an unavailable check, including carries", () => {
    const input = "F".repeat(4090) + ".000001";
    const whole = (BigInt(1) << BigInt(16360)) - BigInt(1);
    const decimal = whole + ".00000005960464477539";
    const reverse = checkSwap(defaultConversion("hexadecimal", "decimal", input), decimal, true);
    expect(reverse.output.split(".")[1]).toHaveLength(20);
    const almost = (maximum - BigInt(1)).toString();
    const carry = almost + "." + "9".repeat(20);
    const binary = "1".repeat(16384) + "." + "0".repeat(20);
    checkSwap(defaultConversion("decimal", "binary", carry), binary, true);
  });

  it("accepts the final octal padding bit only when it adds no precision", () => {
    const whole = maximum - BigInt(1);
    const hex = whole.toString(16).toUpperCase() + "." + "F".repeat(20);
    const octal = whole.toString(8) + "." + "7".repeat(26) + "6";
    const binary = whole.toString(2) + "." + "1".repeat(80);
    checkSwap(defaultConversion("hexadecimal", "octal", hex), octal);
    checkSwap(defaultConversion("octal", "binary", octal), binary);
    checkSwap(defaultConversion("binary", "decimal", binary), maximum + "." + "0".repeat(20), true);
    const extraBit = defaultConversion("octal", "binary", octal.slice(0, -1) + "7");
    expect(calculateConversion(extraBit).result).toBeNull();
  });
});
