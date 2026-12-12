import {
  cleanFormattedValue,
  convertBetweenBases,
  MAX_CONVERSION_BITS,
  type BaseType,
  type ConversionResult,
} from "@/lib/base-conversions";

export const bases: readonly BaseType[] = ["decimal", "binary", "octal", "hexadecimal"];

export const examples: Record<BaseType, readonly string[]> = {
  decimal: ["42", "-13", "10.625"],
  binary: ["101010", "1111", "10.01"],
  octal: ["52", "-15", "12.5"],
  hexadecimal: ["2A", "FFF3", "A.C"],
};

export interface ConversionState {
  from: BaseType;
  to: BaseType;
  input: string;
  grouped: boolean;
  signed: boolean;
  bits?: number;
}

export function defaultConversion(
  from: BaseType | undefined = undefined,
  to: BaseType = "binary",
  input = "",
): ConversionState {
  const source = from ?? (to === "decimal" ? "binary" : "decimal");
  return {
    from: source,
    to: source === to ? (source === "decimal" ? "binary" : "decimal") : to,
    input,
    grouped: true,
    signed: false,
  };
}

export function readConversion(query: string, defaults: ConversionState): ConversionState {
  const params = new URLSearchParams(query);
  const source = bases.find((base) => base === params.get("from"));
  const target = bases.find((base) => base === params.get("to"));
  const from = source ?? (target === defaults.from ? defaults.to : defaults.from);
  const to = target ?? defaults.to;
  const changedPair = from !== defaults.from || to !== defaults.to;
  const state = defaultConversion(
    from,
    to,
    params.get("input") ?? (changedPair ? "" : defaults.input),
  );
  const width = params.get("bits");
  if (
    from === "decimal" &&
    to === "binary" &&
    width &&
    /^[1-9]\d*$/.test(width) &&
    Number(width) <= MAX_CONVERSION_BITS
  ) {
    state.bits = Number(width);
  }
  state.signed = params.get("signed") === "1";
  state.grouped = params.get("group") !== "0";
  return state;
}

export function conversionQuery(state: ConversionState, defaults?: ConversionState): string {
  const params = new URLSearchParams();
  const samePair = state.from === defaults?.from && state.to === defaults.to;
  if (!samePair || state.input) {
    params.set("from", state.from);
    params.set("to", state.to);
  }
  // An explicitly empty field must survive a reload of a prefilled lesson.
  if (state.input || (samePair && defaults.input)) params.set("input", state.input);
  if (state.signed) params.set("signed", "1");
  if (state.bits) params.set("bits", String(state.bits));
  if (!state.grouped) params.set("group", "0");
  const query = params.toString();
  return query ? "?" + query : "";
}

export function calculateConversion({ input, from, to, bits }: ConversionState) {
  if (!input.trim()) return { result: null, error: "" };
  try {
    const result = convertBetweenBases(input, from, to, undefined, false, bits);
    return { result, error: "" };
  } catch (error) {
    return { result: null, error: error instanceof Error ? error.message : "Revisa el número." };
  }
}

export function answer(result: ConversionResult, signed: boolean): string {
  const ordinary = result.unsignedResult ?? result.output;
  const value =
    signed && result.canUseTwosComplement
      ? (result.twosComplementHex ?? result.signedResult ?? ordinary)
      : ordinary;
  return cleanFormattedValue(value);
}

export function swapConversion(
  state: ConversionState,
  result: ConversionResult | null,
): ConversionState {
  const signed = Boolean(state.signed && result?.canUseTwosComplement);
  const input = result ? answer(result, signed) : state.input;
  const sourceWidth = cleanFormattedValue(state.input).length;
  const preserveWidth =
    state.from === "binary" &&
    state.to === "decimal" &&
    result &&
    !state.input.includes(".") &&
    !state.input.includes("-") &&
    sourceWidth > 8;
  return {
    from: state.to,
    to: state.from,
    input,
    grouped: state.grouped,
    signed,
    bits: preserveWidth ? sourceWidth : undefined,
  };
}
