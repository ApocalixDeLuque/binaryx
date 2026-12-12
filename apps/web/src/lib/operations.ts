import {
  binaryToDecimal,
  boothMultiply,
  fixedPointMultiply,
  getFormatRange,
  MAX_ARITHMETIC_BITS,
  parseDecimalInput,
  performArithmetic,
} from "./binary-math";
import type {
  BinaryEncoding,
  FormatConfig,
  NumberValue,
  OperationType,
  RoundingMode,
} from "./types";

export type OperandInput = { encoding: "decimal" | BinaryEncoding; text: string };
export interface Workspace {
  a: OperandInput;
  b: OperandInput;
  format: FormatConfig;
  operation: OperationType;
  roundingMode: RoundingMode;
}

export const encodings = {
  decimal: "Decimal",
  a2: "Binario A2",
  a1: "Binario A1",
  signed: "Signo y magnitud",
} satisfies Record<OperandInput["encoding"], string>;

export const roundingModes = {
  nearest: "Al más cercano",
  "half-away": "Empates lejos de cero",
  trunc: "Hacia cero",
  floor: "Hacia abajo",
} satisfies Record<RoundingMode, string>;

export function parseFormat(name: string): FormatConfig | null {
  if (!/^\d{1,2}\.\d{1,2}$/.test(name)) return null;
  const [integerBits, fractionalBits] = name.split(".").map(Number);
  const totalBits = integerBits + fractionalBits;
  if (integerBits < 1 || totalBits > MAX_ARITHMETIC_BITS) return null;
  return { integerBits, fractionalBits, totalBits, name: `${integerBits}.${fractionalBits}` };
}

export function decimalExample(
  a: number,
  b: number,
  operation: OperationType,
  format: string,
): Workspace {
  const parsed = parseFormat(format);
  if (!parsed) throw new Error("Formato de ejemplo inválido.");
  return {
    a: { encoding: "decimal", text: String(a) },
    b: { encoding: "decimal", text: String(b) },
    format: parsed,
    operation,
    roundingMode: "nearest",
  };
}

export const initialWorkspace = decimalExample(13, 5, "+", "8.0");

export function clearOperands(state: Workspace, format = state.format): Workspace {
  return { ...state, format, a: { ...state.a, text: "" }, b: { ...state.b, text: "" } };
}

export function readOperationLink(params: Pick<URLSearchParams, "get">): Workspace | null {
  const a = params.get("a");
  const b = params.get("b");
  const format = parseFormat(params.get("format") ?? "8.0");
  const op = params.get("op") ?? "add";
  const mode = params.get("round") ?? "nearest";
  const aType = params.get("aType") ?? "decimal";
  const bType = params.get("bType") ?? "decimal";
  if (
    !format ||
    (op !== "add" && op !== "mul") ||
    !Object.hasOwn(roundingModes, mode) ||
    !Object.hasOwn(encodings, aType) ||
    !Object.hasOwn(encodings, bType)
  )
    return null;
  if (
    a === null &&
    b === null &&
    ["format", "op", "round", "aType", "bType"].every((key) => params.get(key) === null)
  )
    return initialWorkspace;
  return {
    a: { encoding: aType as OperandInput["encoding"], text: a ?? "" },
    b: { encoding: bType as OperandInput["encoding"], text: b ?? "" },
    format,
    operation: op === "mul" ? "×" : "+",
    roundingMode: mode as RoundingMode,
  };
}

export function operationLink(href: string, state: Workspace) {
  const url = new URL(href);
  url.hash = "";
  const { a, b, operation, format, roundingMode } = state;
  const params = new URLSearchParams({ a: a.text.trim(), b: b.text.trim() });
  if (a.encoding !== "decimal") params.set("aType", a.encoding);
  if (b.encoding !== "decimal") params.set("bType", b.encoding);
  if (format.name !== initialWorkspace.format.name) params.set("format", format.name);
  if (operation === "×") params.set("op", "mul");
  if (roundingMode !== "nearest") params.set("round", roundingMode);
  url.search = params.toString();
  return url.href;
}

export function parseOperand(
  { text, encoding }: OperandInput,
  format: FormatConfig,
): {
  value: NumberValue | null;
  error?: string;
} {
  if (text === "") return { value: null };
  try {
    const value =
      encoding === "decimal"
        ? parseDecimalInput(text, format)
        : binaryToDecimal(text, format, encoding);
    if (!value.validation.isValid) {
      const suggestion = value.validation.recommendedFormat;
      return {
        value: null,
        error: [
          value.validation.error || "Valor fuera de rango.",
          suggestion && `Prueba el formato ${suggestion.name}.`,
        ]
          .filter(Boolean)
          .join(" "),
      };
    }
    return { value };
  } catch (error) {
    if (encoding !== "decimal") {
      return {
        value: null,
        error: `Escribe ${bitCount(format.totalBits)} con ceros y unos, sin espacios.`,
      };
    }
    return {
      value: null,
      error: error instanceof RangeError ? error.message : "Escribe un número decimal válido.",
    };
  }
}

function calculate(a: NumberValue, b: NumberValue, state: Workspace) {
  const { format, operation, roundingMode } = state;
  const operands = { operandA: a, operandB: b, operation, format: format.name };
  if (operation === "+") {
    return { ...operands, result: performArithmetic(a, b), method: "sum" as const };
  }
  if (!format.fractionalBits) {
    const product = boothMultiply(a.rawInt, b.rawInt, format.totalBits);
    return {
      ...operands,
      method: "booth" as const,
      result: { result: product.bin, resultDecimal: product.result, steps: product.steps },
    };
  }
  const product = fixedPointMultiply(a.decimal, b.decimal, roundingMode, format);
  return {
    ...operands,
    method: "fixed" as const,
    roundingMode,
    result: { ...product, result: product.bin },
  };
}

export type Calculation = ReturnType<typeof calculate>;

export function evaluateWorkspace(state: Workspace) {
  const a = parseOperand(state.a, state.format);
  const b = parseOperand(state.b, state.format);
  const calculation = a.value && b.value ? calculate(a.value, b.value, state) : null;
  return { a, b, calculation };
}

export function bitCount(n: number) {
  return n === 1 ? "1 bit" : `${n} bits`;
}

export function groupBits(bits: string, fraction = 0) {
  const point = bits.length - fraction;
  const integer = bits.slice(0, point).replace(/\B(?=(\d{4})+(?!\d))/g, " ");
  return fraction ? integer + "." + bits.slice(point).replace(/(.{4})(?=.)/g, "$1 ") : integer;
}

export function hexWord(bits: string) {
  const hex = BigInt("0b" + bits)
    .toString(16)
    .toUpperCase();
  return "0x" + hex.padStart(Math.ceil(bits.length / 4), "0");
}

// raw / 2^fraction = raw × 5^fraction / 10^fraction, including 64-bit intermediate products.
export function scaledDecimal(raw: number | string | bigint, fraction: number) {
  const value = BigInt(raw);
  if (!fraction) return value.toString();
  const digits = (value * BigInt(5) ** BigInt(fraction))
    .toString()
    .replace("-", "")
    .padStart(fraction + 1, "0");
  const decimals = digits.slice(-fraction).replace(/0+$/, "");
  return (value < 0 ? "-" : "") + digits.slice(0, -fraction) + (decimals && "." + decimals);
}

export function storedDecimal(value: NumberValue) {
  return scaledDecimal(value.rawInt, value.format.fractionalBits);
}

export function resultDecimal({ operandA, result }: Calculation) {
  const fraction = operandA.format.fractionalBits;
  return fraction
    ? scaledDecimal(Number(result.resultDecimal) * 2 ** fraction, fraction)
    : String(result.resultDecimal);
}

// Independently check the stored words via integer division and remainders.
export function verifyCalculation(calc: Calculation) {
  const { operandA, operandB, method, result } = calc;
  const { fractionalBits, totalBits } = operandA.format;
  const { scale } = getFormatRange(operandA.format);
  const a = BigInt(operandA.rawInt);
  const b = BigInt(operandB.rawInt);
  const width = method === "booth" ? totalBits * 2 : totalBits;
  let expected = method === "sum" ? BigInt.asIntN(width, a + b) : a * b;
  if (method === "fixed") {
    const divisor = BigInt(scale);
    const remainder = expected % divisor;
    const distance = (remainder < 0 ? -remainder : remainder) * BigInt(2);
    const sign = expected < 0 ? BigInt(-1) : BigInt(1);
    expected /= divisor;
    if (calc.roundingMode === "floor" && remainder < 0) expected -= BigInt(1);
    if (calc.roundingMode === "nearest" || calc.roundingMode === "half-away") {
      if (
        distance > divisor ||
        (distance === divisor && (sign > 0 || calc.roundingMode === "half-away"))
      ) {
        expected += sign;
      }
    }
    const limit = BigInt(2 ** (width - 1));
    if (expected >= limit) expected = limit - BigInt(1);
    if (expected < -limit) expected = -limit;
  }
  const decimal = scaledDecimal(expected, fractionalBits);
  const binary = BigInt.asUintN(width, expected).toString(2).padStart(width, "0");
  return { decimal, binary, matches: decimal === resultDecimal(calc) && binary === result.result };
}
