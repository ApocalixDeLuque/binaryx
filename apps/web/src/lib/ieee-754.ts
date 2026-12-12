export type Precision = 32 | 64;
export type FloatField = "decimal" | "bits" | "hex";
export type FloatInput = { field: FloatField; text: string };

const formats = {
  32: { bias: 127, fractionLength: 23, nan: "7FC00000" },
  64: { bias: 1023, fractionLength: 52, nan: "7FF8000000000000" },
};
export const inputLimit = 1200;

type Classification = "normal" | "subnormal" | "zero" | "infinity" | "nan";
type Rounding = "exact" | "rounded" | "overflow" | "underflow" | null;
export interface FloatResult {
  decimal: string;
  exact: string | null;
  bits: string;
  hex: string;
  sign: string;
  exponentBits: string;
  fractionBits: string;
  bias: number;
  storedExponent: number;
  exponent: number | null;
  classification: Classification;
  rounding: Rounding;
}

const zero = BigInt(0);
const one = BigInt(1);
const ten = BigInt(10);

// Round the decimal ratio directly to the target grid. Parsing through Number first
// can move an input onto a binary32 midpoint and round it in the wrong direction.
function roundMagnitude(digits: string, power: number, width: Precision) {
  if (!digits) return { value: 0, exact: true };
  const order = digits.length - 1 + power;
  // Bound integer powers even for exponents with hundreds of digits.
  if (order > 308) return { value: Infinity, exact: false };
  if (order < -324) return { value: 0, exact: false };

  const { bias, fractionLength } = formats[width];
  let numerator = BigInt(digits) * ten ** BigInt(Math.max(0, power));
  let denominator = ten ** BigInt(Math.max(0, -power));
  let exponent = numerator.toString(2).length - denominator.toString(2).length;
  const belowPower =
    exponent >= 0
      ? numerator < denominator << BigInt(exponent)
      : numerator << BigInt(-exponent) < denominator;
  if (belowPower) exponent--;

  // Below the smallest normal, spacing stays fixed at the subnormal step.
  const step = Math.max(1 - bias, exponent) - fractionLength;
  if (step < 0) numerator <<= BigInt(-step);
  else denominator <<= BigInt(step);
  let significand = numerator / denominator;
  const remainder = numerator % denominator;
  const twice = remainder * BigInt(2);
  if (twice > denominator || (twice === denominator && significand & one)) significand++;
  // The rounded integer has at most 53 bits, or is exactly 2^53 after a carry.
  return { value: Number(significand) * 2 ** step, exact: remainder === zero };
}

function writePattern(view: DataView, width: Precision, word: bigint) {
  if (width === 32) view.setUint32(0, Number(word));
  else view.setBigUint64(0, word);
}

function writeDecimal(view: DataView, width: Precision, text: string): Rounding | "invalid" {
  const normalized = text.replaceAll("−", "-").replace(",", ".");
  if (/^nan$/i.test(normalized)) {
    writePattern(view, width, BigInt("0x" + formats[width].nan));
    return null;
  }
  const negative = normalized.startsWith("-");
  const infinite = /^[+-]?(?:infinity|infinito|∞)$/i.test(normalized);
  let magnitude = Infinity;
  let exact = false;
  if (!infinite) {
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(normalized)) return "invalid";
    const [coefficient, power = "0"] = normalized.replace(/^[+-]/, "").split(/e/i);
    const [whole, fraction = ""] = coefficient.split(".");
    const digits = (whole + fraction).replace(/^0+/, "");
    const rounded = roundMagnitude(digits, Number(power) - fraction.length, width);
    magnitude = rounded.value;
    exact = rounded.exact;
  }
  const signed = negative ? -magnitude : magnitude;
  if (width === 32) view.setFloat32(0, signed);
  else view.setFloat64(0, signed);

  if (infinite) return null;
  if (!Number.isFinite(width === 32 ? view.getFloat32(0) : view.getFloat64(0))) return "overflow";
  if (exact) return "exact";
  return magnitude === 0 ? "underflow" : "rounded";
}

// Every finite binary fraction terminates in decimal because 2^-k = 5^k / 10^k.
function exactDecimal(sign: string, significand: bigint, power: number) {
  const prefix = sign === "1" ? "-" : "";
  if (significand === zero) return prefix + "0";
  if (power >= 0) return prefix + (significand << BigInt(power)).toString();
  const places = -power;
  const digits = (significand * BigInt(5) ** BigInt(places)).toString().padStart(places + 1, "0");
  const fraction = digits.slice(-places).replace(/0+$/, "");
  return prefix + digits.slice(0, -places) + (fraction ? "." + fraction : "");
}

function decode(view: DataView, width: Precision, rounding: Rounding): FloatResult {
  // Read the original word directly, including the sign and payload of every NaN.
  const word = width === 32 ? BigInt(view.getUint32(0)) : view.getBigUint64(0);
  const value = width === 32 ? view.getFloat32(0) : view.getFloat64(0);
  const bits = word.toString(2).padStart(width, "0");
  const { fractionLength, bias } = formats[width];
  const sign = bits[0];
  const exponentBits = bits.slice(1, -fractionLength);
  const fractionBits = bits.slice(-fractionLength);
  const storedExponent = parseInt(exponentBits, 2);
  const fraction = BigInt("0b" + fractionBits);
  let classification: Classification = "normal";
  if (storedExponent === 0) classification = fraction === zero ? "zero" : "subnormal";
  if (storedExponent === 2 * bias + 1) classification = fraction === zero ? "infinity" : "nan";

  const exponent = Number.isFinite(value) ? Math.max(1, storedExponent) - bias : null;
  const significand = storedExponent === 0 ? fraction : (one << BigInt(fractionLength)) + fraction;
  return {
    decimal: Object.is(value, -0) ? "-0" : String(value),
    exact: exponent === null ? null : exactDecimal(sign, significand, exponent - fractionLength),
    bits,
    hex: word
      .toString(16)
      .toUpperCase()
      .padStart(width / 4, "0"),
    sign,
    exponentBits,
    fractionBits,
    bias,
    storedExponent,
    exponent,
    classification,
    rounding,
  };
}

export function convertFloat(
  { field, text }: FloatInput,
  width: Precision,
): { result: FloatResult; error: null } | { result: null; error: string } {
  const invalid = (error: string) => ({ result: null, error });
  if (text.length > inputLimit) return invalid(`Usa como máximo ${inputLimit} caracteres.`);
  const raw = text.trim();
  if (!raw) return invalid("Escribe un valor o elige un ejemplo.");
  const view = new DataView(new ArrayBuffer(width / 8));
  if (field === "decimal") {
    const rounding = writeDecimal(view, width, raw);
    if (rounding === "invalid") {
      return invalid(
        "Usa un decimal como −13.25 o 1,2e−3. También puedes escribir Infinity, −∞ o NaN.",
      );
    }
    return { result: decode(view, width, rounding), error: null };
  }

  const binary = field === "bits";
  const digits = raw.replace(binary ? /^0b/i : /^0x/i, "").replace(/\s/g, "");
  if (binary ? !/^[01]+$/.test(digits) : !/^[a-f\d]+$/i.test(digits)) {
    return invalid(binary ? "Usa solo ceros y unos." : "Usa dígitos del 0 al 9 y letras de A a F.");
  }
  const size = binary ? width : width / 4;
  if (digits.length !== size) {
    return invalid(
      `Escribe exactamente ${size} ${binary ? "bits" : "dígitos hexadecimales"}. Llevas ${digits.length}.`,
    );
  }
  writePattern(view, width, BigInt((binary ? "0b" : "0x") + digits));
  return { result: decode(view, width, null), error: null };
}
