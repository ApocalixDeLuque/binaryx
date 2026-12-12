import type BigNumber from "bignumber.js";
import {
  calculateMinBits,
  checkWidth,
  decimalInput,
  getBaseNumber,
  MAX_CONVERSION_BITS,
  MAX_DETAILED_STEPS,
  parseBaseInput,
} from "../utils/calculation-helpers";
import type { ConversionResult, ConversionStep } from "../utils/conversion-types";
import { Decimal, PRECISION, PREFIXES, fractionRow, recordStep, word } from "./shared";
import type { NonDecimal } from "./shared";

type DecimalInput = string | number | BigNumber;

function encodeNegative(result: ConversionResult, integer: bigint, radix: number, bits: number) {
  const digits = radix === 2 ? bits : bits / 4;
  const modulus = BigInt(1) << BigInt(bits);
  const padded = word(integer, radix, digits);
  const inverted = word(modulus - integer - BigInt(1), radix, digits);
  const encoded = word(modulus - integer, radix, digits);

  result.canUseTwosComplement = true;
  result.signedSteps = [];
  recordStep(
    result.signedSteps,
    padded,
    radix === 2 ? "Invertir bits" : "Invertir dígitos",
    inverted,
  );
  recordStep(result.signedSteps, inverted, "+ 1", encoded);
  if (radix === 2) {
    result.output = encoded;
    result.signedResult = encoded;
  } else {
    result.twosComplementHex = encoded;
    const bigEndian = encoded.match(/../g) ?? [];
    result.endianness = { bigEndian, littleEndian: [...bigEndian].reverse() };
  }
}

function fromDecimal(value: DecimalInput, base: NonDecimal, width?: number): ConversionResult {
  checkWidth(width);
  const { source, integer, fraction, negative } = parseBaseInput(decimalInput(value), "decimal");
  const radix = getBaseNumber(base);
  const whole = BigInt(integer);
  const wholeDigits = word(whole, radix, 1);
  const steps: ConversionStep[] = [];
  const integerSteps: NonNullable<ConversionResult["integerSteps"]> = [];
  const fractionalSteps: NonNullable<ConversionResult["fractionalSteps"]> = [];
  const stepsTruncated = wholeDigits.length + (fraction ? PRECISION + 2 : 0) > MAX_DETAILED_STEPS;

  if (stepsTruncated) {
    recordStep(steps, whole.toString(), `Base 10 → ${radix}`, wholeDigits);
  } else {
    let dividend = whole;
    do {
      const quotient = dividend / BigInt(radix);
      const remainder = Number(dividend % BigInt(radix));
      const input = dividend.toString();
      integerSteps.push({
        quotient:
          dividend > BigInt(Number.MAX_SAFE_INTEGER) ? new Decimal(input) : Number(dividend),
        remainder,
      });
      recordStep(
        steps,
        input,
        `÷ ${radix}`,
        quotient.toString(),
        remainder.toString(radix).toUpperCase(),
      );
      dividend = quotient;
    } while (dividend > BigInt(0));
  }

  let magnitude = wholeDigits;
  let rounding: ConversionResult["rounding"];
  if (fraction) {
    let remaining = new Decimal("0." + fraction);
    fractionalSteps.push(fractionRow(remaining, -1));
    let digits = "";
    // The extra product is a guard digit, never an additional output position.
    for (let index = 0; index <= PRECISION; index++) {
      const product = remaining.times(radix);
      const digit = product.integerValue(Decimal.ROUND_DOWN).toNumber();
      const label = digit.toString(radix).toUpperCase();
      recordStep(steps, remaining.toFixed(), `× ${radix}`, product.toFixed(), label);
      if (index === PRECISION) {
        rounding = { precision: PRECISION, nextDigit: digit, roundedUp: digit >= radix / 2 };
        break;
      }
      fractionalSteps.push(fractionRow(product, digit));
      digits += label;
      remaining = product.minus(digit);
      if (remaining.isZero()) break;
    }
    magnitude += "." + digits;
    if (rounding) {
      // Add one unit in the last place to the entire fixed-point word. This
      // handles a carry through all 20 digits into an arbitrarily large integer.
      if (rounding.roundedUp) {
        const incremented = BigInt(PREFIXES[base] + wholeDigits + digits) + BigInt(1);
        const rounded = word(incremented, radix, PRECISION + 1);
        magnitude = rounded.slice(0, -PRECISION) + "." + rounded.slice(-PRECISION);
      }
      const guard = rounding.nextDigit.toString(radix).toUpperCase();
      recordStep(
        steps,
        wholeDigits + "." + digits + guard,
        `Redondear a ${PRECISION} dígitos`,
        magnitude,
      );
    }
  }

  const zero = !/[1-9A-F]/.test(magnitude);
  const isNegative = negative && !zero;
  const ordinary = isNegative ? "-" + magnitude : magnitude;
  const result: ConversionResult = {
    input: source,
    inputBase: "decimal",
    output: ordinary,
    outputBase: base,
    steps,
    stepsTruncated,
    hasFractionalPart: Boolean(fraction),
    integerSteps,
    fractionalSteps,
    rounding,
    isNegative,
    magnitude,
    unsignedResult: ordinary,
    signedResult: ordinary,
    canUseTwosComplement: false,
    flags: { sign: isNegative, zero, overflow: false },
  };

  if (fraction || base === "octal" || (base === "hexadecimal" && !negative)) return result;
  const required = negative ? calculateMinBits("-" + integer) : wholeDigits.length;
  // An explicit minus can describe a magnitude that needs one more sign
  // bit than a full word. Keep the ordinary answer without offering C2.
  if (required > MAX_CONVERSION_BITS) return result;
  if (base === "binary") {
    const bits = Math.max(8, width ?? 0, required);
    if (width !== undefined && width < 8 && required < 8) {
      result.bitLengthWarning =
        "El ancho mínimo de salida es de 8 bits. Se ajustó automáticamente a 8 bits.";
    } else if (width !== undefined && bits !== width) {
      result.bitLengthWarning = `***ADVERTENCIA: La entrada requiere ${bits} bits; se especificaron ${width} bits. Se ajustó automáticamente a ${bits} bits.`;
    }
    if (isNegative) {
      encodeNegative(result, whole, radix, bits);
    } else {
      result.output = result.signedResult = result.unsignedResult = wholeDigits.padStart(bits, "0");
    }
  } else {
    let bits = 16;
    while (bits < required) bits *= 2;
    encodeNegative(result, whole, radix, bits);
  }
  return result;
}

export function decimalToBinary(decimal: DecimalInput, specifiedBits?: number): ConversionResult {
  return fromDecimal(decimal, "binary", specifiedBits);
}

export function decimalToOctal(decimal: DecimalInput): ConversionResult {
  return fromDecimal(decimal, "octal");
}

export function decimalToHexadecimal(decimal: DecimalInput): ConversionResult {
  return fromDecimal(decimal, "hexadecimal");
}
