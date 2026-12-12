export const textFormats = ["text", "binary", "hex", "decimal"] as const;
export type TextFormat = (typeof textFormats)[number];
export type TextEncoding = "UTF-8" | "ASCII";

export const maxBytes = 4096;
const sizeError = `El límite es de ${maxBytes} bytes. Divide la entrada en partes más pequeñas.`;

type Conversion =
  | { values: Record<TextFormat, string>; count: number; error: "" }
  | { values: null; count: null; error: string };

export function binaryByte(byte: number) {
  return byte.toString(2).padStart(8, "0");
}

export function hexByte(byte: number) {
  return byte.toString(16).padStart(2, "0").toUpperCase();
}

function parseBytes(input: string, format: Exclude<TextFormat, "text">): Uint8Array | string {
  const bytes: number[] = [];
  const source = input.trim();
  if (!source) return new Uint8Array();
  for (const token of source.split(/\s*,\s*|\s+/)) {
    if (!token) return "Falta un byte antes o después de una coma.";
    if (format === "decimal") {
      if (!/^\d{1,3}$/.test(token) || Number(token) > 255) {
        return `El byte ${bytes.length + 1} debe ser un entero decimal de 0 a 255.`;
      }
      bytes.push(Number(token));
    } else {
      const binary = format === "binary";
      const width = binary ? 8 : 2;
      const digits = token.replace(binary ? /^0b/i : /^0x/i, "");
      if (!(binary ? /^[01]+$/ : /^[0-9a-f]+$/i).test(digits) || digits.length % width) {
        const rule = binary
          ? "Usa grupos de 8 bits con solo 0 y 1."
          : "Usa pares de cifras hexadecimales del 0 al 9 y de la A a la F.";
        return `Revisa el grupo que empieza en el byte ${bytes.length + 1}. ${rule}`;
      }
      for (let i = 0; i < digits.length; i += width) {
        bytes.push(Number.parseInt(digits.slice(i, i + width), binary ? 2 : 16));
      }
    }
    if (bytes.length > maxBytes) return sizeError;
  }
  return Uint8Array.from(bytes);
}

function invalid(error: string): Conversion {
  return { values: null, count: null, error };
}

export function convertTextBytes(
  input: string,
  format: TextFormat,
  encoding: TextEncoding,
): Conversion {
  // Bound separator-heavy pastes before tokenization. Never truncate a partial character.
  if (input.length > maxBytes * 16) {
    return invalid("Entrada demasiado larga. Usa menos separadores o divide el contenido.");
  }

  let text: string;
  let bytes: Uint8Array;
  if (format === "text") {
    if (input.length > maxBytes) return invalid(sizeError);
    // In Unicode mode only unpaired surrogates match. TextEncoder would silently replace them.
    if (/[\uD800-\uDFFF]/u.test(input)) {
      return invalid("El texto contiene un carácter Unicode incompleto. Vuelve a escribirlo.");
    }
    if (encoding === "ASCII" && /[\u0080-\uFFFF]/.test(input)) {
      return invalid(
        "ASCII solo admite códigos del 0 al 127. Elige UTF-8 para usar tildes, ñ o emojis.",
      );
    }
    text = input;
    bytes = new TextEncoder().encode(text);
    if (bytes.length > maxBytes) return invalid(sizeError);
  } else {
    const parsed = parseBytes(input, format);
    if (typeof parsed === "string") return invalid(parsed);
    bytes = parsed;
    if (encoding === "ASCII") {
      const index = bytes.findIndex((byte) => byte > 127);
      if (index >= 0) {
        return invalid(
          `El byte ${index + 1} vale ${bytes[index]}. ASCII solo admite valores de 0 a 127.`,
        );
      }
    }
    try {
      // Keep a leading U+FEFF so converting back always reproduces the same bytes.
      text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
    } catch {
      return invalid(
        "La secuencia UTF-8 es inválida o está incompleta. Revisa el orden de los bytes y si falta alguno.",
      );
    }
  }

  return {
    values: {
      text,
      binary: Array.from(bytes, binaryByte).join(" "),
      hex: Array.from(bytes, hexByte).join(" "),
      decimal: bytes.join(" "),
    },
    count: bytes.length,
    error: "",
  };
}
