import {
  conversionQuery,
  readConversion,
  type ConversionState,
} from "@/components/conversion-state";

// Fragments stay in the browser, so a full-width word cannot overflow the HTTP request.
const maxQueryLength = 4000;
const inputHash = "#input=";

export function conversionSuffix(state: ConversionState, defaults?: ConversionState, hash = "") {
  const query = conversionQuery(state, defaults);
  if (query.length <= maxQueryLength) {
    return query + (hash.startsWith(inputHash) ? "" : hash);
  }

  const params = new URLSearchParams(query);
  params.delete("input");
  params.set("fragment", "1");
  return `?${params}#${new URLSearchParams({ input: state.input })}`;
}

export function readConversionUrl(
  { search, hash }: Pick<URL, "search" | "hash">,
  defaults: ConversionState,
) {
  const params = new URLSearchParams(search);
  const state = readConversion(search, defaults);
  if (params.get("fragment") === "1" && !params.has("input")) {
    // A missing fragment must not silently restore a guide's example.
    state.input = new URLSearchParams(hash.slice(1)).get("input") ?? "";
  }
  return state;
}
