import type {
  BinaryEncoding,
  BoothResult,
  BoothStep,
  FixedPointResult,
  Flags,
  FormatConfig,
  NumberValue,
  RoundingMode,
} from "./types";

export const MAX_ARITHMETIC_BITS = 32;

const Q8_8: FormatConfig = { totalBits: 16, integerBits: 8, fractionalBits: 8, name: "8.8" };
const ZERO = BigInt(0);
const ONE = BigInt(1);

function assertWidth(bits: number) {
  if (!Number.isInteger(bits) || bits < 1 || bits > MAX_ARITHMETIC_BITS) {
    throw new RangeError(`El ancho debe ser de 1 a ${MAX_ARITHMETIC_BITS} bits.`);
  }
}

export function getFormatRange(format: FormatConfig) {
  const { totalBits, integerBits, fractionalBits } = format;
  assertWidth(totalBits);
  if (
    !Number.isInteger(integerBits) ||
    integerBits < 1 ||
    !Number.isInteger(fractionalBits) ||
    fractionalBits < 0 ||
    integerBits + fractionalBits !== totalBits
  ) {
    throw new RangeError("El formato debe incluir un bit de signo y sumar el ancho total.");
  }
  const scale = 2 ** fractionalBits;
  const limit = 2 ** (integerBits - 1);
  return { min: -limit, max: limit - 1 / scale, scale };
}

function recommendFormat(decimal: number, format: FormatConfig): FormatConfig | undefined {
  const fractionalBits = format.fractionalBits || (Number.isInteger(decimal) ? 0 : 8);
  for (let integerBits = 1; integerBits + fractionalBits <= MAX_ARITHMETIC_BITS; integerBits++) {
    const limit = 2 ** (integerBits - 1);
    if (decimal >= -limit && decimal <= limit - 2 ** -fractionalBits) {
      return {
        totalBits: integerBits + fractionalBits,
        integerBits,
        fractionalBits,
        name: `${integerBits}.${fractionalBits}`,
      };
    }
  }
}

function inputError(
  decimal: number,
  format: FormatConfig,
  range: ReturnType<typeof getFormatRange>,
) {
  if (!Number.isFinite(decimal)) throw new RangeError("El valor debe ser un número finito.");
  if (decimal < range.min || decimal > range.max) {
    // The exact endpoint may have more digits than Number's shortest decimal string.
    const maximum = range.max.toFixed(format.fractionalBits);
    return `Valor ${decimal} excede el rango del formato ${format.name} (${range.min} a ${maximum})`;
  }
  if (!format.fractionalBits && !Number.isInteger(decimal)) {
    return "El formato entero no admite fracciones.";
  }
}

function quantize(decimal: number, scale: number) {
  // The input conversion always rounds ties toward +∞, independent of product rounding.
  return Math.round(decimal * scale) || 0;
}

function word(raw: number, bits: number) {
  return (raw < 0 ? raw + 2 ** bits : raw).toString(2).padStart(bits, "0");
}

/** The tables reconstruct the stored magnitude, including a carry from fractional rounding. */
export function decimalToBinary(decimal: number, format: FormatConfig): NumberValue {
  const range = getFormatRange(format);
  const error = inputError(decimal, format, range);
  const tables: NumberValue["tables"] = { integerDiv: [], fracMul: [] };
  if (error) {
    return {
      format: { ...format },
      decimal,
      rawInt: Number.NaN,
      bin: "",
      isNegative: false,
      tables,
      validation: { isValid: false, error, recommendedFormat: recommendFormat(decimal, format) },
    };
  }

  const rawInt = quantize(decimal, range.scale);
  const magnitude = Math.abs(rawInt) / range.scale;
  let quotient = Math.floor(magnitude);
  let fraction = magnitude - quotient;
  while (quotient > 0) {
    const remainder = quotient % 2;
    quotient = Math.floor(quotient / 2);
    tables.integerDiv.push({ quotient, remainder });
  }
  for (let i = 0; i < format.fractionalBits; i++) {
    const value = fraction * 2;
    const bit = Math.floor(value);
    tables.fracMul.push({ value, bit });
    fraction = value - bit;
  }

  const bin = word(rawInt, format.totalBits);
  const isNegative = rawInt < 0;
  return {
    format: { ...format },
    decimal: decimal || 0,
    rawInt,
    bin,
    isNegative,
    tables,
    A1: isNegative ? word(rawInt - 1, format.totalBits) : undefined,
    A2: isNegative ? bin : undefined,
    validation: { isValid: true },
  };
}

/** Reject partial parses and decimal strings that would silently change a range or rounding decision. */
export function parseDecimalInput(text: string, format: FormatConfig): NumberValue {
  const input = text.trim();
  if (input.length > 512 || !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(input)) {
    throw new Error("Valor decimal inválido. Use formato numérico válido.");
  }
  const value = decimalToBinary(Number(input), format);
  if (!value.validation.isValid) return value;

  const [coefficient, exponent = "0"] = input.toLowerCase().split("e");
  const digits = BigInt(coefficient.replace(".", ""));
  if (digits === ZERO) return value;
  if (value.decimal === 0) throw new RangeError("El valor es demasiado pequeño.");

  // A finite, nonzero Number and bounded coefficient also bound the power of ten.
  const places = (coefficient.split(".")[1]?.length ?? 0) - Number(exponent);
  const denominator = BigInt(10) ** BigInt(Math.max(0, places));
  const scaled =
    (digits << BigInt(format.fractionalBits)) * BigInt(10) ** BigInt(Math.max(0, -places));
  const limit = ONE << BigInt(format.totalBits - 1);
  const error = (scaled - BigInt(value.rawInt) * denominator) * BigInt(2);
  if (
    scaled < -limit * denominator ||
    scaled > (limit - ONE) * denominator ||
    (format.fractionalBits === 0 && error !== ZERO) ||
    error < -denominator ||
    error >= denominator
  ) {
    throw new RangeError("El valor no se puede representar con la precisión indicada.");
  }
  return value;
}

function assertWord(bin: string, bits = bin.length) {
  assertWidth(bits);
  if (typeof bin !== "string" || bin.length !== bits || /[^01]/.test(bin)) {
    throw new Error(`Debe ser exactamente ${bits} bits (solo 0s y 1s)`);
  }
}

function decode(bin: string, encoding: BinaryEncoding) {
  const unsigned = Number.parseInt(bin, 2);
  const modulus = 2 ** bin.length;
  const negative = bin[0] === "1";
  switch (encoding) {
    case "signed":
      return negative ? modulus / 2 - unsigned : unsigned;
    case "a1":
      return negative ? unsigned - (modulus - 1) : unsigned;
    case "a2":
      return negative ? unsigned - modulus : unsigned;
    default: {
      const unsupported: never = encoding;
      throw new Error(`Codificación inválida: ${unsupported}`);
    }
  }
}

export function binaryToDecimal(
  bin: string,
  format: FormatConfig,
  encoding: BinaryEncoding = "a2",
): NumberValue {
  const { scale } = getFormatRange(format);
  assertWord(bin, format.totalBits);
  return decimalToBinary(decode(bin, encoding) / scale, format);
}

/** Zero-extend short bit strings. Each carryMap digit is the carry OUT of that column. */
export function addBinary(
  a: string,
  b: string,
): { result: string; carryMap: string; flags: Flags } {
  assertWord(a);
  assertWord(b);
  const len = Math.max(a.length, b.length);
  const aPadded = a.padStart(len, "0");
  const bPadded = b.padStart(len, "0");

  let result = "";
  let carry = 0;
  let carryMap = "";
  for (let i = len - 1; i >= 0; i--) {
    const sum = Number(aPadded[i]) + Number(bPadded[i]) + carry;
    result = (sum % 2).toString() + result;
    carry = Math.floor(sum / 2);
    carryMap = carry + carryMap;
  }

  const overflow = aPadded[0] === bPadded[0] && result[0] !== aPadded[0];
  const flags: Flags = {
    Z: !result.includes("1"),
    N: result[0] === "1",
    C: carry === 1,
    V: overflow,
    carryMap,
    overflow,
    saturated: false,
  };
  return { result, carryMap, flags };
}

function assertOperand(value: NumberValue) {
  const range = getFormatRange(value.format);
  if (
    value.validation.isValid !== true ||
    inputError(value.decimal, value.format, range) ||
    value.rawInt !== quantize(value.decimal, range.scale) ||
    value.bin !== word(value.rawInt, value.format.totalBits) ||
    value.isNegative !== (value.bin[0] === "1")
  ) {
    throw new Error("El operando no es válido para el formato seleccionado.");
  }
}

export function performArithmetic(a: NumberValue, b: NumberValue) {
  assertOperand(a);
  assertOperand(b);
  if (
    a.format.totalBits !== b.format.totalBits ||
    a.format.fractionalBits !== b.format.fractionalBits
  ) {
    throw new Error("Los operandos deben tener el mismo formato.");
  }
  const { result, carryMap, flags } = addBinary(a.bin, b.bin);
  const resultDecimal = decode(result, "a2") / 2 ** a.format.fractionalBits;
  return { result, resultDecimal, carryMap, flags };
}

function exactInteger(value: bigint) {
  const numeric = Number(value);
  return Number.isSafeInteger(numeric) ? numeric : value.toString();
}

function wideWord(value: bigint, bits: number) {
  return BigInt.asUintN(bits, value).toString(2).padStart(bits, "0");
}

export function boothMultiply(a: number, b: number): BoothResult<number>;
export function boothMultiply(a: number, b: number, bits: number): BoothResult;
export function boothMultiply(a: number, b: number, bits = 8): BoothResult {
  assertWidth(bits);
  const limit = 2 ** (bits - 1);
  if (![a, b].every((x) => Number.isInteger(x) && x >= -limit && x < limit)) {
    throw new RangeError(`Booth requiere enteros con signo de ${bits} bits.`);
  }

  const steps: BoothStep[] = [];
  let A = ZERO;
  let Q = BigInt.asUintN(bits, BigInt(a));
  let Qm1 = 0;
  const M = BigInt(b);
  const highBit = BigInt(bits - 1);
  for (let i = 1; i <= bits; i++) {
    const Q0 = Number(Q & ONE);
    let operation: BoothStep["operation"] = "none";
    if (Q0 === 1 && Qm1 === 0) {
      A -= M;
      operation = "A=A-M";
    } else if (Q0 === 0 && Qm1 === 1) {
      A += M;
      operation = "A=A+M";
    }

    // Keep the extra sign bit through subtraction and shift, even when M is the minimum.
    Q = (Q >> ONE) | ((A & ONE) << highBit);
    A >>= ONE;
    steps.push({
      i,
      Q0,
      Qm1,
      operation,
      A: wideWord(A, bits),
      Q: wideWord(Q, bits),
      Qm1_new: Q0,
    });
    Qm1 = Q0;
  }
  const product = (A << BigInt(bits)) | Q;
  return { result: exactInteger(product), bin: wideWord(product, bits * 2), steps };
}

function roundProduct(product: bigint, shift: bigint, mode: RoundingMode) {
  const half = ONE << (shift - ONE);
  switch (mode) {
    case "nearest":
      return (product + half) >> shift;
    case "half-away":
      return product < ZERO ? -((-product + half) >> shift) : (product + half) >> shift;
    case "trunc":
      return product / (ONE << shift);
    case "floor":
      return product >> shift;
    default: {
      const unsupported: never = mode;
      throw new Error(`Modo de redondeo inválido: ${unsupported}`);
    }
  }
}

export function fixedPointMultiply(
  a: number,
  b: number,
  roundingMode?: RoundingMode,
): FixedPointResult<number>;
export function fixedPointMultiply(
  a: number,
  b: number,
  roundingMode: RoundingMode | undefined,
  format: FormatConfig,
): FixedPointResult;
export function fixedPointMultiply(
  a: number,
  b: number,
  roundingMode: RoundingMode = "nearest",
  format: FormatConfig = Q8_8,
): FixedPointResult {
  const range = getFormatRange(format);
  if (!format.fractionalBits) throw new RangeError("El punto fijo requiere bits fraccionales.");
  const error = inputError(a, format, range) || inputError(b, format, range);
  if (error) throw new RangeError(error);

  const Af = quantize(a, range.scale);
  const Bf = quantize(b, range.scale);
  const product = BigInt(Af) * BigInt(Bf);
  const rounded = roundProduct(product, BigInt(format.fractionalBits), roundingMode);
  const limit = ONE << BigInt(format.totalBits - 1);
  const clamped = rounded < -limit ? -limit : rounded >= limit ? limit - ONE : rounded;
  const shifted = Number(clamped);
  return {
    Af,
    Bf,
    product32: exactInteger(product),
    productExact: product.toString(),
    productBin: wideWord(product, format.totalBits * 2),
    roundedExact: rounded.toString(),
    shifted,
    saturated: clamped !== rounded,
    bin: word(shifted, format.totalBits),
    resultDecimal: shifted / range.scale,
  };
}
