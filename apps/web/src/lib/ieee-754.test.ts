import { describe, expect, it } from "vitest";
import { convertFloat, inputLimit, type FloatField, type Precision } from "./ieee-754";

function read(text: string, width: Precision = 32, field: FloatField = "decimal") {
  const { result, error } = convertFloat({ text, field }, width);
  if (!result) throw new Error(error);
  return result;
}

describe("IEEE 754 decimal input", () => {
  it("splits a negative exact value into its stored fields", () => {
    expect(read("−13,25")).toMatchObject({
      decimal: "-13.25",
      exact: "-13.25",
      bits: "11000001010101000000000000000000",
      hex: "C1540000",
      sign: "1",
      exponentBits: "10000010",
      fractionBits: "10101000000000000000000",
      storedExponent: 130,
      exponent: 3,
      bias: 127,
      classification: "normal",
      rounding: "exact",
    });
    expect(read(" -1325E−2 ", 64)).toMatchObject({
      hex: "C02A800000000000",
      bias: 1023,
      storedExponent: 1026,
      exponent: 3,
      exact: "-13.25",
    });
  });

  it("distinguishes a short display from the exact stored value", () => {
    expect(read("+.1")).toMatchObject({
      hex: "3DCCCCCD",
      rounding: "rounded",
      exact: "0.100000001490116119384765625",
    });
    const double = read("1e-1", 64);
    expect(double).toMatchObject({
      hex: "3FB999999999999A",
      decimal: "0.1",
      rounding: "rounded",
      exact: "0.1000000000000000055511151231257827021181583404541015625",
    });
    expect(read(double.exact!, 64).rounding).toBe("exact");
  });

  it("rounds once to nearest, with ties decided by the low bit", () => {
    expect(read("1.000000059604644775390625").hex).toBe("3F800000");
    expect(read("1.00000005960464477539062500001").hex).toBe("3F800001");
    expect(read("-1.00000017881393432617187499999").hex).toBe("BF800001");
    expect(read("1.000000178813934326171875").hex).toBe("3F800002");
    expect(read("16777217")).toMatchObject({ exact: "16777216", rounding: "rounded" });
    expect(read("9007199254740993", 64)).toMatchObject({
      exact: "9007199254740992",
      rounding: "rounded",
    });
    expect(read("9007199254740995", 64).exact).toBe("9007199254740996");
  });

  it("handles signed zeros, underflow and overflow without treating explicit infinity as overflow", () => {
    expect(read("+0.")).toMatchObject({
      hex: "00000000",
      classification: "zero",
      rounding: "exact",
    });
    expect(read("-0e999999", 64)).toMatchObject({
      hex: "8000000000000000",
      decimal: "-0",
      exact: "-0",
      rounding: "exact",
    });
    expect(read("-7e-46")).toMatchObject({ hex: "80000000", rounding: "underflow" });
    expect(read("7.1e-46")).toMatchObject({ hex: "00000001", rounding: "rounded" });
    expect(read("3.4028236e38")).toMatchObject({ hex: "7F800000", rounding: "overflow" });
    expect(read("-1e309", 64)).toMatchObject({ hex: "FFF0000000000000", rounding: "overflow" });
    expect(read("2e-324", 64)).toMatchObject({ hex: "0000000000000000", rounding: "underflow" });
    expect(read("3e-324", 64).hex).toBe("0000000000000001");
    expect(read("1e" + "9".repeat(400)).rounding).toBe("overflow");
    expect(read("1e-" + "9".repeat(400)).rounding).toBe("underflow");
    expect(read("−∞")).toMatchObject({ hex: "FF800000", rounding: null, exact: null });
    expect(read("+Infinity", 64).hex).toBe("7FF0000000000000");
    expect(read("NaN").hex).toBe("7FC00000");
    expect(read("nan", 64).hex).toBe("7FF8000000000000");
  });
});

describe("IEEE 754 pattern input", () => {
  it("reads the most significant bit first, supports prefixes and keeps leading zeros", () => {
    const result = read("0b0 01111111 10000000000000000000000", 32, "bits");
    expect(result).toMatchObject({ hex: "3FC00000", exact: "1.5", rounding: null });
    expect(read("0X3f c0 00 00", 32, "hex")).toEqual(result);
    expect(read("0x8000 0000 0000 0000", 64, "hex").decimal).toBe("-0");
  });

  it.each([
    ["00000001", "subnormal", -126],
    ["807FFFFF", "subnormal", -126],
    ["00800000", "normal", -126],
    ["7F7FFFFF", "normal", 127],
    ["0000000000000001", "subnormal", -1022],
    ["800FFFFFFFFFFFFF", "subnormal", -1022],
    ["0010000000000000", "normal", -1022],
    ["7FEFFFFFFFFFFFFF", "normal", 1023],
  ] as const)("round-trips the exact decimal expansion of %s", (hex, classification, exponent) => {
    const width = hex.length === 8 ? 32 : 64;
    const result = read(hex, width, "hex");
    expect(result).toMatchObject({ hex, classification, exponent });
    expect(read(result.exact!, width)).toMatchObject({ hex, rounding: "exact" });
    expect(read(result.bits, width, "bits")).toEqual(result);
  });

  it.each(["7F800001", "FFC12345", "7FF0000000000001", "FFF8DEADBEEFCAFE"])(
    "preserves the raw sign and payload of NaN %s",
    (hex) => {
      const width = hex.length === 8 ? 32 : 64;
      const result = read(hex, width, "hex");
      expect(result).toMatchObject({
        hex,
        decimal: "NaN",
        exact: null,
        exponent: null,
        classification: "nan",
      });
      expect(read(result.bits, width, "bits")).toEqual(result);
    },
  );

  it("rejects invalid syntax and wrong widths without returning a stale result", () => {
    for (const field of ["decimal", "bits", "hex"] as const) {
      const cases = {
        decimal: [
          "",
          "1e",
          ".",
          "1 23",
          "0xFF",
          "1,2.3",
          "3foo",
          "--1",
          "9".repeat(inputLimit + 1),
        ],
        bits: ["1", "1".repeat(33), "0".repeat(31) + "2", "0x" + "1".repeat(32)],
        hex: ["f", "12345ABC9", "0000000G", "FFFFFFFFFFFFFFFF", "0x", "-0000000"],
      };
      for (const text of cases[field]) {
        expect(convertFloat({ field, text }, 32)).toEqual({
          result: null,
          error: expect.any(String),
        });
      }
    }
  });
});
