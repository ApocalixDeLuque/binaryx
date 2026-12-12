export const widths = [4, 8, 16, 32, 64] as const;
export type Width = (typeof widths)[number];
export type Base = 2 | 10 | 16;
export type Operand = { base: Base; text: string };
export type Operation = "AND" | "OR" | "XOR" | "NOT" | "shl" | "shr" | "sar" | "rol" | "ror";

export type BitwiseState = {
  width: Width;
  operation: Operation;
  a: Operand;
  b: Operand;
  count: string;
};

export const maskExample: BitwiseState = {
  width: 8,
  operation: "AND",
  a: { base: 10, text: "173" },
  b: { base: 10, text: "15" },
  count: "1",
};

export function secondInput(operation: Operation) {
  switch (operation) {
    case "AND":
    case "OR":
    case "XOR":
      return "b";
    case "NOT":
      return null;
    case "shl":
    case "shr":
    case "sar":
    case "rol":
    case "ror":
      return "count";
    default: {
      const unhandled: never = operation;
      throw new Error(`Operación desconocida: ${unhandled}`);
    }
  }
}

type Parsed = { value: bigint | null; error?: string };

export function parseOperand({ base, text }: Operand, width: Width): Parsed {
  const input = text.trim();
  if (!input) return { value: null };
  if (base === 10) {
    const min = -(BigInt(1) << BigInt(width - 1));
    const max = BigInt.asUintN(width, BigInt(-1));
    if (!/^-?\d+$/.test(input)) {
      return { value: null, error: "Escribe un entero en decimal, por ejemplo 5 o -3." };
    }
    // Bound conversion before passing pasted text to BigInt.
    const digits = input.replace(/^-?0*/, "");
    if (digits.length <= 20) {
      const value = BigInt(digits) * BigInt(input.startsWith("-") ? -1 : 1);
      if (value >= min && value <= max) return { value: BigInt.asUintN(width, value) };
    }
    return { value: null, error: `En ${width} bits escribe un entero de ${min} a ${max}.` };
  }

  const binary = base === 2;
  const digits = input.replace(binary ? /^0b/i : /^0x/i, "");
  if (!(binary ? /^[01]+$/ : /^[0-9a-f]+$/i).test(digits)) {
    return {
      value: null,
      error: binary ? "Usa solo 0 y 1 en binario." : "Usa dígitos del 0 al 9 y letras de A a F.",
    };
  }
  const limit = binary ? width : width / 4;
  if (digits.length > limit) {
    return {
      value: null,
      error: binary
        ? `Usa como máximo ${width} bits.`
        : limit === 1
          ? "En 4 bits cabe un solo dígito hexadecimal."
          : `En ${width} bits caben ${limit} dígitos hexadecimales.`,
    };
  }
  return { value: BigInt((binary ? "0b" : "0x") + digits) };
}

function parseCount(text: string): Parsed {
  const input = text.trim();
  if (!input) return { value: null };
  if (!/^\d+$/.test(input)) {
    return { value: null, error: "Escribe un número entero de posiciones, desde 0." };
  }
  const digits = input.replace(/^0+/, "");
  if (digits.length > 20)
    return { value: null, error: "Usa hasta 20 dígitos para las posiciones." };
  return { value: BigInt(digits) };
}

function apply(operation: Operation, width: Width, a: bigint, other: bigint): bigint {
  const size = BigInt(width);
  // Shifting a full word discards every bit. Rotating a full word restores it.
  const shift = other > size ? size : other;
  const turn = other % size;
  switch (operation) {
    case "AND":
      return a & other;
    case "OR":
      return a | other;
    case "XOR":
      return a ^ other;
    case "NOT":
      return ~a;
    case "shl":
      return a << shift;
    case "shr":
      return a >> shift;
    case "sar":
      return BigInt.asIntN(width, a) >> shift;
    case "rol":
      return (a << turn) | (a >> (size - turn));
    case "ror":
      return (a >> turn) | (a << (size - turn));
    default: {
      const unhandled: never = operation;
      throw new Error(`Operación desconocida: ${unhandled}`);
    }
  }
}

export function formatWord(value: bigint, base: Base, width: Width) {
  const length = base === 2 ? width : base === 16 ? width / 4 : 1;
  return value.toString(base).toUpperCase().padStart(length, "0");
}

export function evaluateBitwise({ operation, width, a, b, count }: BitwiseState) {
  const first = parseOperand(a, width);
  const input = secondInput(operation);
  const other =
    input === "count" ? parseCount(count) : input === "b" ? parseOperand(b, width) : null;
  const right = other ? other.value : BigInt(0);
  if (first.value === null || right === null) {
    return { first, other, result: null };
  }
  const value = BigInt.asUintN(width, apply(operation, width, first.value, right));
  return {
    first,
    other,
    result: {
      a: formatWord(first.value, 2, width),
      b: input === "b" ? formatWord(right, 2, width) : null,
      binary: formatWord(value, 2, width),
      hex: formatWord(value, 16, width),
      unsigned: value.toString(),
      signed: BigInt.asIntN(width, value).toString(),
    },
  };
}

export type BitwiseResult = NonNullable<ReturnType<typeof evaluateBitwise>["result"]>;
