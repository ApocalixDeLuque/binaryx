import { describe, expect, it } from "vitest";
import { defaultConversion } from "@/components/conversion-state";
import { conversionSuffix, readConversionUrl } from "@/components/conversion-url";

const defaults = defaultConversion();
const origin = "https://binaryx.example/conversiones";

describe("shareable conversion URLs", () => {
  it("keeps normal queries and unrelated anchors intact, but clears old input fragments", () => {
    const state = { ...defaults, input: "42" };
    const query = "?from=decimal&to=binary&input=42";
    expect(conversionSuffix(state, defaults, "#main")).toBe(query + "#main");
    expect(conversionSuffix(state, defaults, "#input=123")).toBe(query);
    expect(conversionSuffix(defaults, defaults, "#input=123")).toBe("");
  });

  it("round-trips a complete word and its settings with a bounded HTTP request", () => {
    const state = {
      ...defaultConversion("binary", "decimal", "1001".repeat(4096)),
      signed: true,
      grouped: false,
    };
    const url = new URL(origin + conversionSuffix(state));
    expect(url.search.length).toBeLessThan(100);
    expect(url.searchParams.has("input")).toBe(false);
    expect(readConversionUrl(url, defaults)).toEqual(state);
  });

  it("uses encoded length for the threshold and preserves partially edited input", () => {
    const state = { ...defaults, input: "1,2+".repeat(700) + " #&", bits: 16 };
    const url = new URL(origin + conversionSuffix(state, defaults));
    expect(url.hash).toMatch(/^#input=/);
    expect(readConversionUrl(url, defaults)).toEqual(state);
  });

  it("never treats a missing fragment as a lesson example or overrides an explicit query", () => {
    const guide = defaultConversion("decimal", "binary", "45");
    expect(readConversionUrl(new URL(origin + "?fragment=1"), guide).input).toBe("");
    expect(readConversionUrl(new URL(origin + "?fragment=1&input=31#input=10"), guide).input).toBe(
      "31",
    );
    expect(readConversionUrl(new URL(origin + "#input=10"), guide).input).toBe("45");
  });
});
