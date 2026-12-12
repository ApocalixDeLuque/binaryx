import { describe, expect, it } from "vitest";
import { calculateDigitalUnits, type SpeedUnit, type StorageUnit } from "./digital-units";

const factors = {
  b: 1,
  B: 8,
  kb: 1000,
  kB: 8000,
  Kib: 1024,
  KiB: 8192,
  Mb: 1000000,
  MB: 8000000,
  Mib: 1048576,
  MiB: 8388608,
  Gb: 1000000000,
  GB: 8000000000,
  Gib: 1073741824,
  GiB: 8589934592,
  Tb: 1000000000000,
  TB: 8000000000000,
  Tib: 1099511627776,
  TiB: 8796093022208,
} satisfies Record<StorageUnit, number>;
const units = Object.keys(factors) as StorageUnit[];

// Compare by cross multiplication, independently of the converter's division.
function rational(value: string) {
  const [whole, fraction = ""] = value.split(".");
  const denominator = [...fraction].reduce((scale) => scale * BigInt(10), BigInt(1));
  return { numerator: BigInt(whole + fraction), denominator };
}

describe("digital storage", () => {
  it("preserves all digits in every SI and IEC bit and byte pairing", () => {
    const input = "9007199254740993.000000000000000000000001";
    const original = rational(input);
    for (const from of units) {
      for (const to of units) {
        const { result } = calculateDigitalUnits(input, from, to, "1", "Mbps");
        expect(result).toMatch(/^\d+(?:\.\d+)?$/);
        const output = rational(result!);
        expect(
          output.numerator * BigInt(factors[to]) * original.denominator,
          `${from} to ${to}`,
        ).toBe(original.numerator * BigInt(factors[from]) * output.denominator);
      }
    }
  });

  it("handles decimal commas, leading zeros, fractional bits and zero-byte files", () => {
    expect(calculateDigitalUnits(" 001,25 ", "KiB", "B", "1", "Mbps").result).toBe("1280");
    expect(calculateDigitalUnits(".5", "b", "B", "1", "Mbps").result).toBe("0.0625");
    expect(calculateDigitalUnits("1", "b", "TiB", "1", "bps").result).toBe(
      "0.0000000000001136868377216160297393798828125",
    );
    expect(calculateDigitalUnits("0.000", "TB", "b", "1", "Mbps")).toMatchObject({
      result: "0",
      time: { text: "0 s", rounded: false },
    });
  });

  it("rejects malformed, signed, exponential and oversized amounts without truncation", () => {
    for (const invalid of ["-1", "+1", ".", "1,000.00", "1 024", "1e5", "1x", "9".repeat(257)]) {
      const output = calculateDigitalUnits(invalid, "B", "b", invalid, "bps");
      expect(output).toMatchObject({ result: null, megabytesPerSecond: null, time: null });
      expect(output.sizeError).toBeTruthy();
      expect(output.speedError).toBeTruthy();
    }
    const max = "9".repeat(256);
    expect(calculateDigitalUnits(max, "B", "b", "1", "bps").result).toBe(
      String(BigInt(max) * BigInt(8)),
    );
    expect(calculateDigitalUnits("", "GB", "MB", "", "Mbps")).toMatchObject({
      result: null,
      sizeError: "",
      speedError: "",
      time: null,
    });
  });
});

describe("download time", () => {
  it("distinguishes megabits and megabytes per second and keeps fractional rates", () => {
    expect(calculateDigitalUnits("1", "GB", "MB", "100", "Mbps")).toMatchObject({
      result: "1000",
      megabytesPerSecond: "12.5",
      time: { text: "1 min 20 s", rounded: false },
    });
    expect(calculateDigitalUnits("1", "GB", "MB", "100", "MB/s").time?.text).toBe("10 s");
    expect(calculateDigitalUnits("1.5", "GiB", "b", "0,5", "MiB/s").time?.text).toBe("51 min 12 s");
    expect(calculateDigitalUnits("1", "GiB", "GB", "100", "Mbps").time).toEqual({
      text: "1 min 25.899 s",
      rounded: true,
    });
  });

  it("uses the correct bit rate for each speed unit", () => {
    const rates = {
      bps: 1,
      kbps: 1000,
      Mbps: 1000000,
      Gbps: 1000000000,
      "kB/s": 8000,
      "MB/s": 8000000,
      "GB/s": 8000000000,
      "KiB/s": 8192,
      "MiB/s": 8388608,
      "GiB/s": 8589934592,
    } satisfies Record<SpeedUnit, number>;
    for (const unit of Object.keys(rates) as SpeedUnit[]) {
      expect(calculateDigitalUnits(String(rates[unit]), "b", "TiB", "1", unit).time).toEqual({
        text: "1 s",
        rounded: false,
      });
    }
  });

  it("rounds half up once, carries into larger units and never reports zero for a nonempty file", () => {
    const time = (bits: string) => calculateDigitalUnits(bits, "b", "TiB", "1", "bps").time;
    expect(time("0.00001")).toEqual({ text: "< 0.001 s", rounded: false });
    expect(time("0.001")).toEqual({ text: "0.001 s", rounded: false });
    expect(time("59.999499999999999999999")).toEqual({ text: "59.999 s", rounded: true });
    expect(time("59.9995")).toEqual({ text: "1 min", rounded: true });
    expect(time("86399.9995")).toEqual({ text: "1 d", rounded: true });
    expect(time("90061.125")).toEqual({ text: "1 d 1 h 1 min 1.125 s", rounded: false });
  });

  it("invalidates only the dependent values when a field is missing or invalid", () => {
    for (const speed of ["0", "0.00", "-1", "NaN"]) {
      const output = calculateDigitalUnits("1", "kB", "KiB", speed, "Mbps");
      expect(output).toMatchObject({ result: "0.9765625", time: null, megabytesPerSecond: null });
      expect(output.speedError).toBeTruthy();
    }
    expect(calculateDigitalUnits("", "kB", "KiB", "8", "Mbps")).toMatchObject({
      result: null,
      time: null,
      megabytesPerSecond: "1",
    });
  });
});
