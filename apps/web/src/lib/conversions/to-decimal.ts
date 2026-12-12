import {
  checkWidth,
  getBaseNumber,
  MAX_DETAILED_STEPS,
  parseBaseInput,
} from "../utils/calculation-helpers";
import type { ConversionResult, ConversionStep } from "../utils/conversion-types";
import {
  BITS_PER_DIGIT,
  Decimal,
  PRECISION,
  PREFIXES,
  fractionRow,
  recordStep,
  word,
} from "./shared";
import type { NonDecimal } from "./shared";

const scale = BigInt("1" + "0".repeat(PRECISION));

/** Exact integer division makes one rounding decision for the entire fraction. */
function renderDecimal(integer: bigint, fraction: string, base: NonDecimal) {
  if (!fraction) return { magnitude: integer.toString(), rounding: undefined };
  const numerator = BigInt(PREFIXES[base] + fraction);
  const denominator = BigInt(1) << BigInt(BITS_PER_DIGIT[base] * fraction.length);
  const scaled = numerator * scale;
  const remainder = scaled % denominator;
  const nextDigit = Number((remainder * BigInt(10)) / denominator);
  const roundedUp = nextDigit >= 5;
  const rounded = integer * scale + scaled / denominator + BigInt(roundedUp ? 1 : 0);
  const digits = rounded.toString().padStart(PRECISION + 1, "0");
  return {
    magnitude: digits.slice(0, -PRECISION) + "." + digits.slice(-PRECISION),
    rounding: remainder ? { precision: PRECISION, nextDigit, roundedUp } : undefined,
  };
}

function positionalSteps(
  integer: string,
  fraction: string,
  radix: number,
  steps: ConversionStep[],
  fractionalSteps: NonNullable<ConversionResult["fractionalSteps"]>,
) {
  let factor = new Decimal(1);
  for (let index = 0; index < integer.length; index++) {
    const input = integer[integer.length - 1 - index];
    const contribution = factor.times(parseInt(input, radix));
    recordStep(steps, input, `× ${radix}^${index}`, contribution.toFixed());
    factor = factor.times(radix);
  }
  if (!fraction) return "";
  const unit = new Decimal(1).div(radix);
  let total = new Decimal(0);
  factor = unit;
  for (let index = 0; index < fraction.length; index++) {
    const input = fraction[index];
    const digit = parseInt(input, radix);
    const contribution = factor.times(digit);
    recordStep(steps, input, `× ${radix}^-${index + 1}`, contribution.toFixed());
    total = total.plus(contribution);
    fractionalSteps.push(fractionRow(contribution, digit));
    factor = factor.times(unit);
  }
  fractionalSteps.unshift(fractionRow(total, -1));
  return total.toFixed().slice(1);
}

function toDecimal(input: string, base: NonDecimal, width?: number): ConversionResult {
  checkWidth(width);
  const { source, integer, fraction, digits, negative } = parseBaseInput(input, base);
  const radix = getBaseNumber(base);
  const whole = BigInt(PREFIXES[base] + integer);
  const { magnitude, rounding } = renderDecimal(whole, fraction, base);
  const steps: ConversionStep[] = [];
  const fractionalSteps: NonNullable<ConversionResult["fractionalSteps"]> = [];
  const stepsTruncated = integer.length + fraction.length + (rounding ? 1 : 0) > MAX_DETAILED_STEPS;
  if (stepsTruncated) {
    recordStep(steps, digits, `Base ${radix} → 10`, magnitude);
  } else {
    const exactFraction = positionalSteps(integer, fraction, radix, steps, fractionalSteps);
    if (rounding) {
      recordStep(
        steps,
        whole.toString() + exactFraction,
        `Redondear a ${PRECISION} dígitos`,
        magnitude,
      );
    }
  }

  const zero = !/[1-9]/.test(magnitude);
  const ordinary = negative && !zero ? "-" + magnitude : magnitude;
  const canUseTwosComplement =
    !negative && !fraction && base !== "octal" && parseInt(integer[0], radix) >= radix / 2;
  let signedResult = ordinary;
  let signedSteps: ConversionStep[] | undefined;
  if (canUseTwosComplement) {
    const bits = integer.length * BITS_PER_DIGIT[base];
    const absolute = (BigInt(1) << BigInt(bits)) - whole;
    const decremented = word(whole - BigInt(1), radix, integer.length);
    const inverted = word(absolute, radix, integer.length);
    signedResult = "-" + absolute.toString();
    signedSteps = [];
    recordStep(signedSteps, integer, "− 1", decremented);
    recordStep(
      signedSteps,
      decremented,
      radix === 2 ? "Invertir bits" : "Invertir dígitos",
      inverted,
    );
    recordStep(signedSteps, inverted, `Base ${radix} → 10`, absolute.toString());
    recordStep(signedSteps, absolute.toString(), "Aplicar signo negativo", signedResult);
  }

  // Specifying a binary width historically selects the signed output. Always
  // decode the actual digits, ignoring separators, the point and any minus.
  const actualBits = integer.length + fraction.length;
  const output = width === undefined ? ordinary : signedResult;
  const isNegative = output.startsWith("-");
  return {
    input: source,
    inputBase: base,
    output,
    outputBase: "decimal",
    steps,
    signedSteps,
    stepsTruncated,
    integerSteps: [],
    fractionalSteps,
    hasFractionalPart: Boolean(fraction),
    rounding,
    isNegative,
    magnitude: base === "binary" ? digits : magnitude,
    unsignedResult: ordinary,
    signedResult,
    canUseTwosComplement,
    flags: { sign: isNegative, zero, overflow: false },
    bitLengthWarning:
      width !== undefined && width !== actualBits
        ? `***ADVERTENCIA: La entrada tiene ${actualBits} bits; se especificaron ${width} bits. Se ajustó automáticamente a ${actualBits} bits.`
        : undefined,
  };
}

export function binaryToDecimal(binary: string, specifiedBits?: number): ConversionResult {
  return toDecimal(binary, "binary", specifiedBits);
}

export function octalToDecimal(octal: string): ConversionResult {
  return toDecimal(octal, "octal");
}

export function hexadecimalToDecimal(hex: string): ConversionResult {
  return toDecimal(hex, "hexadecimal");
}
