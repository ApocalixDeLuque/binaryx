import { describe, expect, it } from "vitest";
import { convertTextBytes, maxBytes, textFormats, type TextFormat } from "./text-bytes";
import { searchAscii } from "./text-bytes-ascii";

describe("text and bytes", () => {
  const samples = [
    {
      text: "Año",
      binary: "01000001 11000011 10110001 01101111",
      hex: "41 C3 B1 6F",
      decimal: "65 195 177 111",
    },
    {
      text: "🙂",
      binary: "11110000 10011111 10011001 10000010",
      hex: "F0 9F 99 82",
      decimal: "240 159 153 130",
    },
    {
      text: " €",
      binary: "00100000 11100010 10000010 10101100",
      hex: "20 E2 82 AC",
      decimal: "32 226 130 172",
    },
  ];

  for (const values of samples) {
    it.each(textFormats)(`converts %s for ${values.text} using known byte values`, (format) => {
      expect(convertTextBytes(values[format], format, "UTF-8")).toEqual({
        values,
        count: 4,
        error: "",
      });
    });
  }

  it("preserves a BOM, NUL, line endings, tabs, combining accents and trailing spaces", () => {
    const text = "\uFEFF\0\r\n\te\u0301 ";
    const hex = "EF BB BF 00 0D 0A 09 65 CC 81 20";
    expect(convertTextBytes(text, "text", "UTF-8").values?.hex).toBe(hex);
    expect(convertTextBytes(hex, "hex", "UTF-8").values?.text).toBe(text);
    expect(convertTextBytes("EF BF BD", "hex", "UTF-8").values?.text).toBe("�");
  });

  it("keeps typed spaces while ignoring separators in an empty byte stream", () => {
    expect(convertTextBytes("   ", "text", "ASCII").values?.hex).toBe("20 20 20");
    expect(convertTextBytes("   ", "hex", "ASCII").count).toBe(0);
    expect(convertTextBytes("", "text", "UTF-8").count).toBe(0);
  });

  it("accepts compact bytes, prefixes, commas and mixed whitespace", () => {
    expect(convertTextBytes(" 0x41c3, 0xB1\n6f ", "hex", "UTF-8").values).toEqual(samples[0]);
    expect(convertTextBytes("0b0100000101000010", "binary", "ASCII").values?.text).toBe("AB");
    expect(convertTextBytes("065, 066\t67", "decimal", "ASCII").values?.text).toBe("ABC");
  });

  const malformed: [TextFormat, string][] = [
    ["binary", "0000000"],
    ["binary", "0000 0000"],
    ["binary", "01000002"],
    ["binary", "0b"],
    ["decimal", "256"],
    ["decimal", "1000"],
    ["decimal", "-1"],
    ["decimal", "1.5"],
    ["decimal", "1e2"],
    ["decimal", "65, ,66"],
    ["hex", ",41"],
    ["hex", "41,"],
    ["hex", "4 1"],
    ["hex", "0x"],
    ["hex", "ABC"],
    ["hex", "4Z"],
    ["text", "\uD800"],
    ["text", "\uDFFF"],
  ];

  it.each(malformed)("rejects malformed %s input %j without partial results", (format, input) => {
    expect(convertTextBytes(input, format, "UTF-8")).toEqual({
      values: null,
      count: null,
      error: expect.any(String),
    });
    expect(convertTextBytes(input, format, "UTF-8").error).toBeTruthy();
  });

  it.each(["FF", "C3", "80", "C0 80", "E2 28 A1", "ED A0 80", "F4 90 80 80", "F0 9F 99"])(
    "rejects invalid UTF-8 %s instead of inserting replacement characters",
    (hex) => {
      expect(convertTextBytes(hex, "hex", "UTF-8")).toMatchObject({
        values: null,
        error: expect.stringContaining("UTF-8"),
      });
    },
  );

  it("accepts every ASCII code and rejects both UTF-8 and extended bytes in ASCII mode", () => {
    const codes = Array.from({ length: 128 }, (_, index) => index);
    const text = String.fromCharCode(...codes);
    expect(convertTextBytes(text, "text", "ASCII").values?.decimal).toBe(codes.join(" "));
    expect(convertTextBytes(codes.join(" "), "decimal", "ASCII").values?.text).toBe(text);
    expect(convertTextBytes("é", "text", "ASCII").error).toContain("ASCII");
    expect(convertTextBytes("🙂", "text", "ASCII").error).toContain("ASCII");
    expect(convertTextBytes("41 80", "hex", "ASCII").error).toContain("byte 2");
    expect(convertTextBytes("255", "decimal", "ASCII").error).toContain("ASCII");
    expect(convertTextBytes("C3 B1", "hex", "ASCII").error).toContain("ASCII");
  });

  it("limits decoded bytes without splitting multibyte characters or truncating pasted input", () => {
    const limit = "🙂".repeat(maxBytes / 4);
    expect(convertTextBytes(limit, "text", "UTF-8").count).toBe(maxBytes);
    expect(convertTextBytes(limit + "a", "text", "UTF-8").values).toBeNull();
    expect(convertTextBytes("00".repeat(maxBytes + 1), "hex", "ASCII").values).toBeNull();
    expect(convertTextBytes(" ".repeat(100000), "decimal", "ASCII").values).toBeNull();
  });
});

describe("ASCII reference", () => {
  it("lists all 128 codes in order with exact, padded byte representations", () => {
    const rows = searchAscii("");
    expect(rows).toHaveLength(128);
    rows.forEach(({ code, binary, hex, symbol, name }, index) => {
      expect(code).toBe(index);
      expect(binary).toMatch(/^[01]{8}$/);
      expect(Number.parseInt(binary, 2)).toBe(index);
      expect(hex).toMatch(/^[0-9A-F]{2}$/);
      expect(Number.parseInt(hex, 16)).toBe(index);
      if (code >= 33 && code <= 126) expect(symbol).toBe(String.fromCharCode(code));
      else expect(name).toBeTruthy();
    });
  });

  it.each([
    ["A", 65],
    ["a", 97],
    ["65", 65],
    ["0x41", 65],
    ["01000001", 65],
    ["0b01000001", 65],
    [" ", 32],
    ["espacio", 32],
    ["salto de linea", 10],
    ["lf", 10],
    ["CR", 13],
    ["DEL", 127],
    ["0x7f", 127],
    ["\u007e", 126],
  ] as const)("finds %s by code, symbol or Spanish description", (query, expected) => {
    expect(searchAscii(query).map((row) => row.code)).toEqual([expected]);
  });

  it("disambiguates a single digit and rejects codes outside the table", () => {
    expect(searchAscii("0").map((row) => row.code)).toEqual([0, 48]);
    expect(searchAscii("128")).toEqual([]);
    expect(searchAscii("0xFF")).toEqual([]);
    expect(searchAscii("🙂")).toEqual([]);
  });
});
