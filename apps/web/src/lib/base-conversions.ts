import { decimalToBinary, decimalToHexadecimal, decimalToOctal } from "./conversions/from-decimal";
import { regroup } from "./conversions/regroup";
import { binaryToDecimal, hexadecimalToDecimal, octalToDecimal } from "./conversions/to-decimal";
import { getBaseNumber } from "./utils/calculation-helpers";
import type { BaseType, ConversionResult } from "./utils/conversion-types";
import { formatWithGrouping } from "./utils/formatting-utils";

export type { BaseType, ConversionResult, ConversionStep } from "./utils/conversion-types";
export {
  formatWithGrouping,
  formatDisplayValue,
  cleanFormattedValue,
  formatDecimalOutput,
} from "./utils/formatting-utils";
export {
  MAX_CONVERSION_BITS,
  MAX_CONVERSION_DIGITS,
  calculateMinBits,
  getBaseName,
  getBaseNumber,
} from "./utils/calculation-helpers";
export { validateDecimalInput } from "./conversions/decimal-to-binary";
export { validateBinaryInput, calculateTwosComplement } from "./conversions/binary-to-decimal";
export {
  decimalToBinary,
  decimalToOctal,
  decimalToHexadecimal,
  binaryToDecimal,
  octalToDecimal,
  hexadecimalToDecimal,
};

export function binaryToOctal(binary: string): ConversionResult {
  return regroup(binary, "binary", "octal");
}

export function octalToBinary(octal: string): ConversionResult {
  return regroup(octal, "octal", "binary");
}

export function binaryToHexadecimal(binary: string): ConversionResult {
  return regroup(binary, "binary", "hexadecimal");
}

export function hexadecimalToBinary(hex: string): ConversionResult {
  return regroup(hex, "hexadecimal", "binary");
}

export function octalToHexadecimal(octal: string): ConversionResult {
  return regroup(octal, "octal", "hexadecimal");
}

export function hexadecimalToOctal(hex: string): ConversionResult {
  return regroup(hex, "hexadecimal", "octal");
}

export function convertBetweenBases(
  input: string,
  fromBase: BaseType,
  toBase: BaseType,
  _format?: { totalBits: number; integerBits: number; fractionalBits: number },
  useGrouping: boolean = true,
  decimalToBinaryBits?: number,
  binaryToDecimalBits?: number,
): ConversionResult {
  getBaseNumber(fromBase);
  getBaseNumber(toBase);
  if (fromBase === toBase) {
    throw new Error(`Conversion from ${fromBase} to ${toBase} not supported`);
  }

  let result: ConversionResult;
  if (fromBase === "decimal") {
    if (toBase === "binary") result = decimalToBinary(input, decimalToBinaryBits);
    else if (toBase === "octal") result = decimalToOctal(input);
    else result = decimalToHexadecimal(input);
  } else if (toBase === "decimal") {
    if (fromBase === "binary") result = binaryToDecimal(input, binaryToDecimalBits);
    else if (fromBase === "octal") result = octalToDecimal(input);
    else result = hexadecimalToDecimal(input);
  } else {
    result = regroup(input, fromBase, toBase);
  }

  // Hexadecimal and octal expansions already have meaningful nibble/triad
  // boundaries. Their callers group them separately for display.
  if (useGrouping && !(toBase === "binary" && fromBase !== "decimal")) {
    result.output = formatWithGrouping(result.output, toBase);
  }
  return result;
}
