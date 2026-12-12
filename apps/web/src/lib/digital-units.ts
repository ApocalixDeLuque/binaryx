// All factors are exact integers below 2^53. Only the factors, never the input,
// pass through Number. A lowercase b denotes bits, an uppercase B denotes bytes.
export const bitsPerUnit = {
  b: 1,
  B: 8,
  kB: 8 * 1000,
  KiB: 8 * 1024,
  MB: 8 * 1000 ** 2,
  MiB: 8 * 1024 ** 2,
  GB: 8 * 1000 ** 3,
  GiB: 8 * 1024 ** 3,
  TB: 8 * 1000 ** 4,
  TiB: 8 * 1024 ** 4,
  kb: 1000,
  Kib: 1024,
  Mb: 1000 ** 2,
  Mib: 1024 ** 2,
  Gb: 1000 ** 3,
  Gib: 1024 ** 3,
  Tb: 1000 ** 4,
  Tib: 1024 ** 4,
};

export type StorageUnit = keyof typeof bitsPerUnit;

export const speedUnits = {
  bps: "b",
  kbps: "kb",
  Mbps: "Mb",
  Gbps: "Gb",
  "kB/s": "kB",
  "MB/s": "MB",
  "GB/s": "GB",
  "KiB/s": "KiB",
  "MiB/s": "MiB",
  "GiB/s": "GiB",
} satisfies Record<string, StorageUnit>;

export type SpeedUnit = keyof typeof speedUnits;

type Quantity = { numerator: bigint; denominator: bigint };
const zero = BigInt(0);
const maxDigits = 256;

function parseBits(input: string, unit: StorageUnit, isSpeed = false) {
  const text = input.trim().replace(",", ".");
  if (!text) return { value: null, error: "" };
  if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(text)) {
    return {
      value: null,
      error: "Usa solo cifras y un punto o coma decimal, sin separar los miles.",
    };
  }
  const [whole, fraction = ""] = text.split(".");
  if (whole.length + fraction.length > maxDigits) {
    return { value: null, error: `Usa como máximo ${maxDigits} cifras.` };
  }
  const numerator = BigInt(whole + fraction) * BigInt(bitsPerUnit[unit]);
  if (isSpeed && numerator === zero) {
    return { value: null, error: "La velocidad debe ser mayor que cero." };
  }
  return {
    value: { numerator, denominator: BigInt("1" + "0".repeat(fraction.length)) },
    error: "",
  };
}

// Each denominator consists only of factors of 2 and 5, so long division
// always terminates. Never round a converted size before estimating time.
function inUnit(bits: Quantity, unit: StorageUnit) {
  const divisor = bits.denominator * BigInt(bitsPerUnit[unit]);
  let remainder = bits.numerator % divisor;
  let digits = "";
  while (remainder !== zero) {
    remainder *= BigInt(10);
    digits += String(remainder / divisor);
    remainder %= divisor;
  }
  return String(bits.numerator / divisor) + (digits ? "." + digits : "");
}

function downloadTime(size: Quantity, speed: Quantity) {
  const numerator = size.numerator * speed.denominator * BigInt(1000);
  const divisor = speed.numerator * size.denominator;
  if (numerator > zero && numerator < divisor) return { text: "< 0.001 s", rounded: false };

  // Round once, before splitting the result into days, hours, minutes and seconds.
  const ms = (numerator + divisor / BigInt(2)) / divisor;
  const days = ms / BigInt(86_400_000);
  const hours = (ms / BigInt(3_600_000)) % BigInt(24);
  const minutes = (ms / BigInt(60_000)) % BigInt(60);
  const seconds = (ms / BigInt(1000)) % BigInt(60);
  const fraction = String(ms % BigInt(1000))
    .padStart(3, "0")
    .replace(/0+$/, "");
  const parts = [];
  if (days) parts.push(`${days} d`);
  if (hours) parts.push(`${hours} h`);
  if (minutes) parts.push(`${minutes} min`);
  if (seconds || fraction || !parts.length)
    parts.push(`${seconds}${fraction ? "." + fraction : ""} s`);
  return { text: parts.join(" "), rounded: numerator % divisor !== zero };
}

export function calculateDigitalUnits(
  size: string,
  from: StorageUnit,
  to: StorageUnit,
  speed: string,
  speedUnit: SpeedUnit,
) {
  const file = parseBits(size, from);
  const rate = parseBits(speed, speedUnits[speedUnit], true);
  return {
    sizeError: file.error,
    speedError: rate.error,
    result: file.value && inUnit(file.value, to),
    megabytesPerSecond: rate.value && inUnit(rate.value, "MB"),
    time: file.value && rate.value && downloadTime(file.value, rate.value),
  };
}
