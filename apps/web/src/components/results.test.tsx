import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ConversionPanel } from "@/components/conversion-panel";
import { ConversionResultsPanel } from "@/components/conversion-results-panel";
import { binaryToDecimal, decimalToBinary, type ConversionResult } from "@/lib/base-conversions";

vi.mock("next/navigation", () => ({
  useRouter: () => ({}),
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

vi.mock("@/components/conversion-copy", () => ({
  CopyLink: ({ path }: { path: string }) => <a href={path}>Copiar enlace</a>,
  CopyResult: () => null,
}));

function renderResults(result: ConversionResult, signed?: boolean) {
  const markup = renderToStaticMarkup(<ConversionResultsPanel result={result} signed={signed} />);
  const html = new DOMParser().parseFromString(markup, "text/html");
  const flag = Array.from(html.querySelectorAll("dt")).find(
    (dt) => dt.textContent === "Negativo (N)",
  );
  return {
    negative: flag?.nextElementSibling?.textContent,
    status: html.querySelector('[role="status"]')?.textContent,
    text: html.body.textContent,
  };
}

describe("conversion results", () => {
  it("keeps the selected width when sharing and regrouping negative zero", () => {
    function renderLink(url: string) {
      window.history.replaceState(null, "", url);
      const markup = renderToStaticMarkup(<ConversionPanel />);
      return new DOMParser().parseFromString(markup, "text/html");
    }
    const initial = renderLink("/conversiones?input=-0&bits=16");
    expect(initial.querySelector("output")?.textContent).toBe("0000 0000 0000 0000");
    const link = initial.querySelector("a")?.getAttribute("href");
    expect(link).toBe("/conversiones?from=decimal&to=binary&input=-0&bits=16");
    expect(renderLink(link + "&group=0").querySelector("output")?.textContent).toBe("0".repeat(16));
  });

  it("shows the selected sign and actual input width in both interpretations", () => {
    const result = binaryToDecimal("1111 1111", 16);
    const ordinary = renderResults(result);
    expect(ordinary.text).toContain("255");
    expect(ordinary.negative).toBe("0");
    expect(ordinary.text).not.toContain("Vuelve a colocar el signo menos");
    const signed = renderResults(result, true);
    expect(signed.text).toContain("-1");
    expect(signed.negative).toBe("1");
    for (const view of [ordinary, signed]) {
      expect(view.status).toContain("8 bits");
      expect(view.status).not.toContain("insuficiente");
    }
  });

  it("counts only binary digits and preserves an explicit minus", () => {
    const negative = renderResults(binaryToDecimal("-1111 1111", 16));
    expect(negative.negative).toBe("1");
    expect(negative.text).toContain("Vuelve a colocar el signo menos");
    expect(negative.status).toContain("8 bits");
    expect(renderResults(binaryToDecimal("10.01", 8)).status).toContain("4 bits");
  });

  it("reports a widened C2 output only when that word is selected", () => {
    const result = decimalToBinary(-129, 8);
    expect(renderResults(result).status).toBeUndefined();
    const signed = renderResults(result, true);
    expect(signed.negative).toBe("1");
    expect(signed.status).toContain("9 bits");
  });
});
