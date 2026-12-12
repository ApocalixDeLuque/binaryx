import BigNumber from "bignumber.js";
import type { BaseType, ConversionStep } from "../utils/conversion-types";

export type NonDecimal = Exclude<BaseType, "decimal">;
export const BITS_PER_DIGIT = { binary: 1, octal: 3, hexadecimal: 4 } as const;
export const PREFIXES = { binary: "0b", octal: "0o", hexadecimal: "0x" } as const;
export const PRECISION = 20;
// Keep plain decimal step strings local to this module. Converting a number should
// never change the rounding policy of other calculations in the application.
export const Decimal = BigNumber.clone({ EXPONENTIAL_AT: 1e9 });

export function recordStep(
  steps: ConversionStep[],
  input: string,
  operation: string,
  output: string,
  remainder?: string,
) {
  steps.push({ step: steps.length + 1, input, operation, output, remainder });
}

export function fractionRow(value: BigNumber, bit: number) {
  return { value: value.toNumber(), exactValue: value.toFixed(), bit };
}

export function word(value: bigint, radix: number, digits: number) {
  return value.toString(radix).toUpperCase().padStart(digits, "0");
}
