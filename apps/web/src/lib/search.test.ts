import { describe, expect, it } from "vitest";
import { directory, publicEntries, resources } from "./catalog";
import { findEntries } from "./search";
import { socialPath } from "./seo";

const entries = [...publicEntries.filter((e) => e.href !== directory.href), ...resources];

describe("Spanish tool discovery", () => {
  it.each([
    ["cómo convertir decimal a binario", "/conversiones/decimal-a-binario"],
    ["binario a decimal", "/conversiones/binario-a-decimal"],
    ["ASCII", "/texto-binario"],
    ["UTF-8", "/texto-binario"],
    ["mascaras", "/operaciones-bit-a-bit"],
    ["lógica booleana", "/operaciones-bit-a-bit"],
    ["base 7", "/bases-2-36"],
    ["GiB a MB", "/bits-y-bytes"],
    ["IEEE754", "/ieee-754"],
    ["reto final", "/aprender#reto"],
  ])("finds %s", (query, expected) => {
    expect(findEntries(entries, query)[0]?.href).toBe(expected);
  });
  it("keeps canonical and image references unique without fragment-only entries", () => {
    expect(publicEntries.length).toBe(31);
    expect(new Set(publicEntries.map((e) => socialPath(e.href))).size).toBe(publicEntries.length);
    expect(publicEntries.some((e) => e.href.includes("#"))).toBe(false);
    expect(findEntries(entries, " ")).toEqual(entries);
    expect(findEntries(entries, "ninguna-coincidencia")).toEqual([]);
  });
});
