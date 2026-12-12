import BigNumber from "bignumber.js";
import { BITS_PER_DIGIT, PRECISION, PREFIXES } from "../conversions/shared";
import type { BaseType } from "./conversion-types";

// Allow the full binary expansion of the largest supported hexadecimal input.
export const MAX_CONVERSION_DIGITS = 4096;
export const MAX_CONVERSION_BITS = MAX_CONVERSION_DIGITS * 4;
export const MAX_DETAILED_STEPS = 256;

const maxMagnitude = (BigInt(1) << BigInt(MAX_CONVERSION_BITS)) - BigInt(1);
const widthError = `El valor supera el límite de ${MAX_CONVERSION_BITS} bits.`;
const integerLimits: Record<BaseType, number> = {
  binary: MAX_CONVERSION_BITS,
  octal: maxMagnitude.toString(8).length,
  decimal: maxMagnitude.toString().length,
  hexadecimal: MAX_CONVERSION_DIGITS,
};

// Decimal rounding can produce 20 hex places. The same tail must still fit
// after regrouping into bits or triads, independently of integer padding.
const fractionBits = PRECISION * BITS_PER_DIGIT.hexadecimal;
const digitLimits: Record<BaseType, number> = {
  binary: integerLimits.binary + fractionBits,
  octal: integerLimits.octal + Math.ceil(fractionBits / BITS_PER_DIGIT.octal),
  decimal: integerLimits.decimal + PRECISION,
  hexadecimal: integerLimits.hexadecimal + PRECISION,
};

export function checkWidth(width?: number): void {
  if (
    width !== undefined &&
    (!Number.isInteger(width) || width < 1 || width > MAX_CONVERSION_BITS)
  ) {
    throw new Error(`El ancho debe ser un número entero de 1 a ${MAX_CONVERSION_BITS} bits.`);
  }
}

/** Check the exponent before expanding even a short BigNumber such as 1e100000000. */
export function decimalInput(value: number | BigNumber | string): string {
  if (typeof value === "string") return value;
  const number = typeof value === "number" ? new BigNumber(value) : value;
  if (!BigNumber.isBigNumber(number) || !number.isFinite()) {
    throw new Error("El número decimal no es válido o está fuera del rango representable.");
  }
  const integerDigits = Math.max(1, (number.e ?? 0) + 1);
  if (integerDigits > integerLimits.decimal) throw new Error(lengthError(integerLimits.decimal));
  const digits = integerDigits + (number.decimalPlaces() ?? 0);
  if (digits > digitLimits.decimal) throw new Error(lengthError(digitLimits.decimal));
  return number.toFixed();
}

/** Signed integer width, including the asymmetric negative endpoint. */
export function calculateMinBits(decimal: number | BigNumber | string | bigint): number {
  if (typeof decimal === "bigint" && (decimal > maxMagnitude || decimal < -maxMagnitude)) {
    throw new Error(widthError);
  }
  const value = typeof decimal === "bigint" ? decimal.toString() : decimalInput(decimal);
  const { integer, fraction, negative } = parseBaseInput(value, "decimal");
  if (/[1-9]/.test(fraction)) throw new Error("El complemento a dos requiere un número entero.");
  const magnitude = BigInt(integer);
  if (magnitude === BigInt(0)) return 1;
  const bits = magnitude.toString(2);
  return negative && /^10*$/.test(bits) ? bits.length : bits.length + 1;
}

/**
 * Get base name in Spanish
 */
export function getBaseName(base: BaseType): string {
  switch (base) {
    case "binary":
      return "Binario";
    case "decimal":
      return "Decimal";
    case "octal":
      return "Octal";
    case "hexadecimal":
      return "Hexadecimal";
    default: {
      const exhaustiveCheck: never = base;
      throw new Error(`Base no compatible: ${exhaustiveCheck}`);
    }
  }
}

/**
 * Get the base number for a base type
 */
export function getBaseNumber(base: BaseType): number {
  switch (base) {
    case "binary":
      return 2;
    case "decimal":
      return 10;
    case "octal":
      return 8;
    case "hexadecimal":
      return 16;
    default: {
      const exhaustiveCheck: never = base;
      throw new Error(`Base no compatible: ${exhaustiveCheck}`);
    }
  }
}

const patterns: Record<BaseType, RegExp> = {
  binary: /^-?[01]+(?:\s+[01]+)*(?:\.[01]+(?:\s+[01]+)*)?$/,
  decimal: /^-?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/,
  octal: /^-?[0-7]+(?:\s+[0-7]+)*(?:\.[0-7]+(?:\s+[0-7]+)*)?$/,
  hexadecimal: /^-?[0-9A-Fa-f]+(?:\s+[0-9A-Fa-f]+)*(?:\.[0-9A-Fa-f]+(?:\s+[0-9A-Fa-f]+)*)?$/,
};

/**
 * Create validation error message
 */
export function getValidationError(_input: string, base: BaseType): string {
  switch (base) {
    case "binary":
      return "La entrada binaria debe contener solo 0s y 1s, con punto decimal opcional";
    case "decimal":
      return "La entrada decimal debe contener solo dígitos, con punto decimal opcional";
    case "octal":
      return "La entrada octal debe contener solo dígitos 0-7, con punto decimal opcional";
    case "hexadecimal":
      return "La entrada hexadecimal debe contener solo dígitos hexadecimales válidos, con punto decimal opcional";
    default: {
      const exhaustiveCheck: never = base;
      throw new Error(`Base no compatible: ${exhaustiveCheck}`);
    }
  }
}

function lengthError(limit: number): string {
  return `La entrada no puede superar ${limit} dígitos.`;
}

function sizeError(digits: string, base: BaseType): string {
  const [integer, fraction = ""] = digits.split(".");
  if (integer.length > integerLimits[base]) return lengthError(integerLimits[base]);
  const count = integer.length + fraction.length;
  if (count > digitLimits[base]) return lengthError(digitLimits[base]);
  if (count < integerLimits[base]) return "";

  // The top octal or decimal digit can straddle the word boundary. A carry
  // from a fractional result must also stay within the largest integer.
  const whole = BigInt(base === "decimal" ? integer : PREFIXES[base] + integer);
  if (whole > maxMagnitude || (whole === maxMagnitude && /[1-9A-Fa-f]/.test(fraction))) {
    return widthError;
  }
  if (base === "decimal" || !fraction) return "";

  // Keep the original word budget or the rounded tail, whichever is wider.
  // Regrouping strips right-hand zero padding from octal and hex only.
  const available = Math.max(fractionBits, MAX_CONVERSION_BITS - whole.toString(2).length);
  const excess = fraction.length * BITS_PER_DIGIT[base] - available;
  if (excess <= 0) return "";
  if (base === "binary") return widthError;
  return BigInt(PREFIXES[base] + fraction) % (BigInt(1) << BigInt(excess)) ? widthError : "";
}

export function inputError(input: string, base: BaseType): string {
  if (!Object.hasOwn(patterns, base)) throw new Error(`Base no compatible: ${base}`);
  if (typeof input !== "string") return getValidationError(input, base);
  if (input.length > 2 * digitLimits[base] + 2) return lengthError(digitLimits[base]);
  const trimmed = input.trim();
  if (!trimmed) return "La entrada no puede estar vacía";
  if (!patterns[base].test(trimmed)) {
    if (base === "binary") return "Formato binario inválido. Use solo 0s y 1s.";
    if (base === "decimal")
      return "Formato decimal inválido. Use solo números y punto decimal opcional.";
    return getValidationError(input, base);
  }
  return sizeError(trimmed.replace(/[-,\s]/g, ""), base);
}

export function validateInput(input: string, base: BaseType): boolean {
  return !inputError(input, base);
}

export function parseBaseInput(input: string, base: BaseType) {
  const error = inputError(input, base);
  if (error) throw new Error(error);
  const source = input.trim().toUpperCase();
  const digits = source.replace(/^-/, "").replace(/[\s,]/g, "");
  const [integer, fraction = ""] = digits.split(".");
  const zero = !/[1-9A-F]/.test(digits);
  return { source, integer, fraction, digits, zero, negative: !zero && source.startsWith("-") };
}
