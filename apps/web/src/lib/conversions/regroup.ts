import { getBaseNumber, MAX_DETAILED_STEPS, parseBaseInput } from "../utils/calculation-helpers";
import type { ConversionResult, ConversionStep } from "../utils/conversion-types";
import { BITS_PER_DIGIT, recordStep } from "./shared";
import type { NonDecimal } from "./shared";

const labels = { binary: "bin", octal: "oct", hexadecimal: "hex" } as const;

// Powers of two share an exact binary representation. Never pass through a
// rounded decimal fraction when regrouping octal triads and hexadecimal nibbles.
export function regroup(input: string, from: NonDecimal, to: NonDecimal): ConversionResult {
  const { source, integer, fraction, digits, negative, zero } = parseBaseInput(input, from);
  const sourceWidth = BITS_PER_DIGIT[from];
  const targetWidth = BITS_PER_DIGIT[to];
  const steps: ConversionStep[] = [];
  const count = integer.length + fraction.length;
  const expansionRows = from === "binary" ? 0 : count;
  const groupingRows =
    to === "binary"
      ? 0
      : Math.ceil((integer.length * sourceWidth) / targetWidth) +
        Math.ceil((fraction.length * sourceWidth) / targetWidth);
  const stepsTruncated = expansionRows + groupingRows > MAX_DETAILED_STEPS;

  function expand(part: string) {
    if (from === "binary") return part;
    return Array.from(part, (digit) => {
      const bits = parseInt(digit, getBaseNumber(from)).toString(2).padStart(sourceWidth, "0");
      if (!stepsTruncated) recordStep(steps, digit, `${labels[from]}→bin`, bits);
      return bits;
    }).join("");
  }

  function group(bits: string, fractional: boolean) {
    if (to === "binary") return bits;
    const length = Math.ceil(bits.length / targetWidth) * targetWidth;
    const padded = fractional ? bits.padEnd(length, "0") : bits.padStart(length, "0");
    const groups: string[] = [];
    for (let i = 0; i < length; i += targetWidth) {
      const chunk = padded.slice(i, i + targetWidth);
      const digit = parseInt(chunk, 2).toString(getBaseNumber(to)).toUpperCase();
      if (!stepsTruncated) recordStep(steps, chunk, `bin→${labels[to]}`, digit);
      groups.push(digit);
    }
    return groups.join("");
  }

  const integerBits = expand(integer);
  const fractionalBits = expand(fraction);
  const preserveNibbles = from === "hexadecimal" && to === "binary";
  const whole = group(integerBits, false);
  const normalized = preserveNibbles ? whole : whole.replace(/^0+/, "") || "0";
  let end = fractionalBits.length;
  if (from !== "binary") {
    while (end && fractionalBits[end - 1] === "0") end--;
  }
  const tail = group(fractionalBits.slice(0, end), true);
  const magnitude = tail ? normalized + "." + tail : normalized;
  const output = negative ? "-" + magnitude : magnitude;
  if (stepsTruncated)
    recordStep(steps, digits, `Base ${getBaseNumber(from)} → ${getBaseNumber(to)}`, magnitude);
  return {
    input: source,
    inputBase: from,
    output,
    outputBase: to,
    steps,
    stepsTruncated,
    isNegative: negative,
    hasFractionalPart: Boolean(fraction),
    magnitude,
    unsignedResult: output,
    canUseTwosComplement: false,
    flags: { sign: negative, zero, overflow: false },
  };
}
