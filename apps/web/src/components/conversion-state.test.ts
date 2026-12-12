import { describe, expect, it } from "vitest";
import {
  answer,
  bases,
  calculateConversion,
  conversionQuery,
  defaultConversion,
  readConversion,
  swapConversion,
  type ConversionState,
} from "@/components/conversion-state";
import { displayNumber } from "@/components/formatted-number";
import { verifyConversion } from "@/components/results/verification";
import type { BaseType } from "@/lib/base-conversions";

function convert(state: ConversionState) {
  const { result, error } = calculateConversion(state);
  if (!result) throw new Error(error);
  return result;
}

describe("conversion links", () => {
  const defaults = defaultConversion();

  it("keeps the public link format and restores explicit empty input on a guide", () => {
    const query = "?from=decimal&to=binary&input=42";
    expect(conversionQuery(readConversion(query, defaults))).toBe(query);
    expect(conversionQuery(defaults, defaults)).toBe("");
    expect(defaultConversion(undefined, "decimal")).toMatchObject({
      from: "binary",
      to: "decimal",
    });
    const guide = defaultConversion("hexadecimal", "octal", "D6");
    expect(readConversion("", guide)).toEqual(guide);
    const cleared = conversionQuery({ ...guide, input: "" }, guide);
    expect(readConversion(cleared, guide).input).toBe("");
  });

  it("preserves grouped input, width and signed settings through sharing", () => {
    const state = { ...defaults, input: "-1,234", signed: true, grouped: false, bits: 16 };
    expect(readConversion(conversionQuery(state), defaults)).toEqual(state);
    expect(readConversion("?from=bogus&to=bad&bits=Infinity", defaults)).toEqual(defaults);
    for (const base of bases) {
      expect(readConversion("?from=" + base + "&to=" + base, defaults).to).not.toBe(base);
    }
  });

  it.each(["+", "2.3.4", "1 000", "12,3", "12abc", "−3", "5."])(
    "preserves invalid text %s without an answer",
    (input) => {
      const state = readConversion(conversionQuery({ ...defaults, input }), defaults);
      expect(state.input).toBe(input);
      const { result, error } = calculateConversion(state);
      expect(result).toBeNull();
      expect(error).toBeTruthy();
    },
  );
});

describe("active answer and inverse", () => {
  const fractions: Record<BaseType, string> = {
    binary: "-1010.101",
    octal: "-12.5",
    decimal: "-10.62500000000000000000",
    hexadecimal: "-A.A",
  };
  for (const from of bases) {
    for (const to of bases.filter((base) => base !== from)) {
      it(`swaps negative fractions from ${from} to ${to} with no C2 or display separators`, () => {
        const state = { ...defaultConversion(from, to, fractions[from]), signed: true };
        const result = convert(state);
        const swapped = swapConversion(state, result);
        expect(swapped).toMatchObject({ from: to, to: from, input: fractions[to], signed: false });
        expect(answer(convert(swapped), false)).toBe(fractions[from]);
        expect(verifyConversion(result, false)).toMatchObject({ matches: true, rounded: false });
      });
    }
  }

  it("keeps a signed 16-bit word on both swaps", () => {
    const state = { ...defaultConversion("decimal", "binary", "-13"), signed: true, bits: 16 };
    const result = convert(state);
    expect(answer(result, false)).toBe("-1101");
    const swapped = swapConversion(state, result);
    expect(swapped.input).toBe("1111111111110011");
    expect(swapConversion(swapped, convert(swapped))).toEqual(state);
  });

  it("compares sign extensions as the same value and preserves byte boundaries", () => {
    const result = convert(defaultConversion("hexadecimal", "decimal", "FE"));
    expect(verifyConversion(result, true)).toMatchObject({ matches: true, extended: true });
    expect(answer(result, true)).toBe("-2");
    expect(answer(result, false)).toBe("254");
    expect(displayNumber("FFEC", "hexadecimal")).toBe("FF EC");
    expect(displayNumber("-10100.10001", "binary")).toBe("-1 0100.1000 1");
    expect(displayNumber("-10100.10001", "binary", false)).toBe("-10100.10001");
    expect(displayNumber("1234.567", "decimal")).toBe("1,234.567");
  });

  it("reports precision loss on reverse conversion", () => {
    const result = convert(defaultConversion("decimal", "binary", "0.1"));
    expect(verifyConversion(result, false)).toMatchObject({ rounded: true, matches: false });
  });
});
