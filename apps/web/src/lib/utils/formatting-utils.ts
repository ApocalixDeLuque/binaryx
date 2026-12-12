import BigNumber from "bignumber.js";
import type { BaseType } from "./conversion-types";

function groupDigits(digits: string, size: number, fromRight: boolean, separator: string): string {
  const groups: string[] = [];
  let start = 0;
  if (fromRight && digits.length % size) {
    start = digits.length % size;
    groups.push(digits.slice(0, start));
  }
  for (let index = start; index < digits.length; index += size) {
    groups.push(digits.slice(index, index + size));
  }
  return groups.join(separator);
}

function grouped(value: string, base: BaseType, hexSize: number): string {
  const clean = cleanFormattedValue(value);
  if (!/^-?[0-9A-Fa-f]+(?:\.[0-9A-Fa-f]+)?$/.test(clean)) return value;
  const sign = clean.startsWith("-") ? "-" : "";
  const [integer, fraction] = clean.slice(sign.length).split(".");
  const size = base === "hexadecimal" ? hexSize : base === "binary" ? 4 : 3;
  const decimal = base === "decimal";
  const whole = groupDigits(integer, size, true, decimal ? "," : " ");
  if (fraction === undefined) return sign + whole;
  const tail = decimal ? fraction : groupDigits(fraction, size, false, " ");
  return `${sign}${whole}.${tail}`;
}

export function formatWithGrouping(value: string, base: BaseType): string {
  return grouped(value, base, 4);
}

export function formatDisplayValue(value: string, base: BaseType): string {
  return base === "decimal" ? value : grouped(value, base, 2);
}

/** Strip display separators only after the input has been validated. */
export function cleanFormattedValue(value: string): string {
  return value.replace(/[\s,]/g, "");
}

export function formatDecimalOutput(num: number | bigint): string {
  if (typeof num === "bigint") return num.toString();
  if (!Number.isFinite(num))
    throw new Error("El número decimal no es válido o está fuera del rango representable.");
  return new BigNumber(num).toFixed();
}
