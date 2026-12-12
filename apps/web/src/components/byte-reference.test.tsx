import { act } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BinaryGlossary } from "@/components/binary-glossary";
import { ByteReference } from "@/components/byte-reference";
import { answer, calculateConversion, defaultConversion } from "@/components/conversion-state";
import { readConversionUrl } from "@/components/conversion-url";
import { decimalToBinary, decimalToHexadecimal, decimalToOctal } from "@/lib/base-conversions";

let root: Root | undefined;

afterEach(() => {
  if (root) act(() => root?.unmount());
  root = undefined;
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

function mount() {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const container = document.createElement("div");
  document.body.append(container);
  container.innerHTML = renderToString(<ByteReference />);
  act(() => {
    root = hydrateRoot(container, <ByteReference />);
  });
  const input = container.querySelector("input")!;
  const base = container.querySelector('[role="combobox"]')!;
  return {
    input,
    enter(text: string) {
      act(() => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(
          input,
          text,
        );
        input.dispatchEvent(new Event("input", { bubbles: true }));
      });
    },
    choose(key: string) {
      act(() => {
        base.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
      });
    },
  };
}

function readRows(container: ParentNode) {
  return Array.from(container.querySelectorAll("tbody tr"), (row) =>
    Array.from(row.children, (cell) => cell.textContent),
  );
}

function expectedPage(start: number) {
  return Array.from({ length: 16 }, (_, index) => {
    const value = start + index;
    return [
      String(value),
      decimalToBinary(value).output,
      decimalToOctal(value).output,
      decimalToHexadecimal(value).output,
    ];
  });
}

function expectConversion(source: string, target: string, input: string, expected: string) {
  const url = new URL(document.querySelector("a")!.href);
  expect(url.pathname).toBe("/conversiones");
  const state = readConversionUrl(url, defaultConversion());
  expect(state).toMatchObject({ from: source, to: target, input, signed: false });
  const { result } = calculateConversion(state);
  expect(answer(result!, state.signed)).toBe(expected);
}

describe("byte reference", () => {
  it("serves a semantic table and native glossary without hydration", () => {
    const html = renderToString(
      <>
        <ByteReference />
        <BinaryGlossary />
      </>,
    );
    const page = new DOMParser().parseFromString(html, "text/html");
    expect(page.querySelector("#tabla h2")?.textContent).toBe("Tabla de conversiones");
    expect(
      Array.from(page.querySelectorAll('th[scope="col"]'), (cell) => cell.textContent),
    ).toEqual(["Decimal", "Binario", "Octal", "Hexadecimal"]);
    expect(page.querySelectorAll('th[scope="row"]')).toHaveLength(16);
    expect(readRows(page)).toEqual(expectedPage(0));
    expect(page.querySelector("#glosario h2")?.textContent).toBe("Glosario");
    const names = Array.from(
      page.querySelectorAll("#glosario details > summary"),
      (item) => item.textContent,
    ).join(" ");
    for (const topic of [
      "A2",
      "C2",
      "carry",
      "overflow",
      "I.F",
      "Booth",
      "endian",
      "Redondeo",
      "Banderas",
    ]) {
      expect(names).toContain(topic);
    }
  });

  it("matches the calculator on all 256 values and stops at the endpoints", () => {
    mount();
    const previous = document.querySelector<HTMLButtonElement>('[aria-label="Página anterior"]')!;
    const next = document.querySelector<HTMLButtonElement>('[aria-label="Página siguiente"]')!;
    expect(previous.disabled).toBe(true);
    expectConversion("decimal", "binary", "13", "00001101");
    expect(document.body.textContent).toContain("8 + 4 + 1 = 13");
    for (let start = 0; start < 256; start += 16) {
      expect(readRows(document)).toEqual(expectedPage(start));
      if (start < 240) act(() => next.click());
    }
    expect(next.disabled).toBe(true);
    act(() => previous.click());
    expect(readRows(document)).toEqual(expectedPage(224));
  });

  it.each([
    ["b", "00001101", "11111111", "2", "100000000", "binary"],
    ["o", "15", "377", "8", "400", "octal"],
    ["h", "D", "ff", "g", "100", "hexadecimal"],
  ])(
    "looks up unsigned %s values and links to the same calculation",
    (key, initial, text, invalid, beyond, base) => {
      const { input, enter, choose } = mount();
      choose(key);
      expect(input.value).toBe(initial);
      enter(text);
      expect(document.querySelector("tr[aria-current] th")?.textContent).toBe("255");
      expectConversion(base, "decimal", text.toUpperCase(), "255");
      for (const rejected of [invalid, beyond]) {
        enter(rejected);
        expect(input.getAttribute("aria-invalid")).toBe("true");
        expect(document.querySelector("a")).toBeNull();
        expect(
          document.getElementById(input.getAttribute("aria-describedby")!)?.textContent,
        ).toBeTruthy();
      }
    },
  );

  it("never strips invalid characters, truncates a decimal, or links to a stale result", () => {
    const { input, enter } = mount();
    for (const text of [
      "2.5",
      "-3",
      "1e3",
      "12.50",
      "0.123456789",
      "1,234.56",
      "abc",
      "12abc",
      "-0",
      "12345678901234567890",
      "1.2.3",
      ".5",
      "5.",
      "+3",
      "−3",
      "1 000",
      "256",
    ]) {
      enter(text);
      expect(input.value).toBe(text);
      expect(input.getAttribute("aria-invalid")).toBe("true");
      expect(document.querySelector("tr[aria-current],a")).toBeNull();
    }
    enter("");
    expect(document.querySelector("tr[aria-current],a,[role=alert]")).toBeNull();
    enter("  42 ");
    expectConversion("decimal", "binary", "42", "00101010");
    enter("007");
    expectConversion("decimal", "binary", "7", "00000111");
    enter("0");
    expectConversion("decimal", "binary", "0", "00000000");
    expect(document.body.textContent).toContain("Todos los bits son 0");
  });
});
