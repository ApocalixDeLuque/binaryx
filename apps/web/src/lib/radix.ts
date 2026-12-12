export const RADIX_DIGITS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
export const MAX_RADIX_LENGTH = 512;
export const MAX_RADIX_LINES = 100;
export const MAX_RADIX_PLACES = 64;

export interface RadixOptions {
  from: number;
  to: number;
  places: number;
  mode: "period" | "round" | "truncate";
}

export type RadixResult =
  | { error: string }
  | {
      value: string;
      kind: "exact" | "repeating" | "rounded" | "truncated";
      periodic: boolean;
    };

const zero = BigInt(0);
const one = BigInt(1);
const two = BigInt(2);

function validBase(base: number) {
  return Number.isInteger(base) && base >= 2 && base <= RADIX_DIGITS.length;
}

function parseNumber(input: string, from: number) {
  if (input.length > MAX_RADIX_LENGTH) {
    return { error: `Máximo ${MAX_RADIX_LENGTH} caracteres por línea.` };
  }
  const text = input.trim();
  if (!text) return { error: "Falta un número." };
  // Validate ASCII before uppercasing so that, for example, ß never becomes SS.
  const match = /^([+-]?)([0-9a-zA-Z]*)(?:[.,]([0-9a-zA-Z]*)(?:\(([0-9a-zA-Z]+)\))?)?$/.exec(text);
  if (!match || (!match[2] && !match[3] && !match[4]) || (match[3] === "" && !match[4])) {
    return { error: "Escribe un número como 10, -1.01 o 0.(1). Usa un solo punto o coma." };
  }

  const [, sign, integer, fraction = "", period = ""] = match;
  const base = BigInt(from);
  let numerator = zero;
  let repeating = zero;
  const prefix = integer + fraction;
  const digits = (prefix + period).toUpperCase();
  for (let index = 0; index < digits.length; index++) {
    const digit = RADIX_DIGITS.indexOf(digits[index]);
    if (digit >= from) return { error: `«${digits[index]}» no es un dígito de la base ${from}.` };
    if (index < prefix.length) numerator = numerator * base + BigInt(digit);
    else repeating = repeating * base + BigInt(digit);
  }

  let denominator = base ** BigInt(fraction.length);
  if (period) {
    // A block of k recurring digits contributes block / (base^k - 1) after the prefix.
    const factor = base ** BigInt(period.length) - one;
    numerator = numerator * factor + repeating;
    denominator *= factor;
  }
  return { numerator, denominator, negative: sign === "-" };
}

export function convertRadix(input: string, { from, to, places, mode }: RadixOptions): RadixResult {
  if (!validBase(from) || !validBase(to)) return { error: "Elige bases del 2 al 36." };
  if (!Number.isInteger(places) || places < 0 || places > MAX_RADIX_PLACES) {
    return { error: `Elige entre 0 y ${MAX_RADIX_PLACES} cifras fraccionarias.` };
  }
  const parsed = parseNumber(input, from);
  if (parsed.error !== undefined) return { error: parsed.error };
  const { numerator, denominator, negative } = parsed;
  const base = BigInt(to);
  let scaled = numerator / denominator;
  let remainder = numerator % denominator;
  let length = 0;
  const seen = new Map<bigint, number>();
  while (remainder !== zero && length < places) {
    if (mode === "period") {
      if (seen.has(remainder)) break;
      seen.set(remainder, length);
    }
    remainder *= base;
    scaled = scaled * base + remainder / denominator;
    remainder %= denominator;
    length++;
  }

  // Also check the remainder at the limit. The cycle may end on the last allowed digit.
  const start = seen.get(remainder);
  const approximate = remainder !== zero && start === undefined;
  if (approximate && mode === "round" && remainder * two >= denominator) scaled += one;
  const digits = scaled
    .toString(to)
    .toUpperCase()
    .padStart(length + 1, "0");
  const point = digits.length - length;
  const sign = negative && scaled !== zero ? "-" : "";
  const whole = sign + digits.slice(0, point);
  const fraction = digits.slice(point);
  if (start !== undefined) {
    return {
      value: `${whole}.${fraction.slice(0, start)}(${fraction.slice(start)})`,
      kind: "repeating",
      periodic: true,
    };
  }
  const value = length ? whole + "." + fraction : whole;
  if (!approximate) return { value, kind: "exact", periodic: false };
  // A finite expansion must terminate within this many additional places:
  // no prime factor of the reduced denominator can have a larger exponent.
  const bound = BigInt(denominator.toString(2).length);
  return {
    value,
    kind: mode === "round" ? "rounded" : "truncated",
    periodic: (remainder * base ** bound) % denominator !== zero,
  };
}

export function convertRadixLines(input: string, options: RadixOptions) {
  if (input.length > MAX_RADIX_LINES * (MAX_RADIX_LENGTH + 2)) {
    return { error: "El texto supera el límite. Divide la lista en partes.", rows: [] };
  }
  if (!input) return { error: "", rows: [] };
  const lines = input.split(/\r\n?|\n/);
  // A trailing newline is common in copied columns. Preserve all internal row numbers.
  if (lines.at(-1) === "") lines.pop();
  if (lines.length > MAX_RADIX_LINES) {
    return { error: `Máximo ${MAX_RADIX_LINES} líneas por lote.`, rows: [] };
  }
  return { error: "", rows: lines.map((line) => convertRadix(line, options)) };
}
