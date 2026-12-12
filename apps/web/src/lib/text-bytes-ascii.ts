import { binaryByte, hexByte } from "./text-bytes";

const controls = [
  ["NUL", "Nulo"],
  ["SOH", "Inicio de encabezado"],
  ["STX", "Inicio de texto"],
  ["ETX", "Fin de texto"],
  ["EOT", "Fin de transmisión"],
  ["ENQ", "Consulta"],
  ["ACK", "Acuse de recibo"],
  ["BEL", "Alerta sonora"],
  ["BS", "Retroceso"],
  ["HT", "Tabulación horizontal"],
  ["LF", "Salto de línea"],
  ["VT", "Tabulación vertical"],
  ["FF", "Salto de página"],
  ["CR", "Retorno de carro"],
  ["SO", "Cambio al juego alternativo"],
  ["SI", "Vuelta al juego principal"],
  ["DLE", "Escape de enlace de datos"],
  ["DC1", "Control de dispositivo 1"],
  ["DC2", "Control de dispositivo 2"],
  ["DC3", "Control de dispositivo 3"],
  ["DC4", "Control de dispositivo 4"],
  ["NAK", "Acuse negativo"],
  ["SYN", "Sincronización"],
  ["ETB", "Fin de bloque de transmisión"],
  ["CAN", "Cancelación"],
  ["EM", "Fin del medio"],
  ["SUB", "Sustitución"],
  ["ESC", "Escape"],
  ["FS", "Separador de archivos"],
  ["GS", "Separador de grupos"],
  ["RS", "Separador de registros"],
  ["US", "Separador de unidades"],
  ["SP", "Espacio"],
];
controls[127] = ["DEL", "Borrado"];

function normalize(query: string) {
  return query
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

const ascii = Array.from({ length: 128 }, (_, code) => {
  const [symbol, name] = controls[code] ?? [String.fromCharCode(code), ""];
  return { code, symbol, name, binary: binaryByte(code), hex: hexByte(code) };
});

export function searchAscii(query: string) {
  if (query === " ") return [ascii[32]];
  const term = query.trim();
  if (!term) return ascii;
  if (/^(?:0b)?[01]{8}$/i.test(term)) {
    return ascii.filter((row) => row.binary === term.slice(-8));
  }
  if (/^0x[0-9a-f]{2}$/i.test(term)) {
    return ascii.filter((row) => row.hex === term.slice(-2).toUpperCase());
  }
  if (/^\d+$/.test(term)) {
    const code = Number(term);
    return ascii.filter((row) => row.code === code || row.symbol === term);
  }
  if (term.length === 1) return ascii.filter((row) => row.symbol === term);
  const upper = term.toUpperCase();
  const exact = ascii.find((row) => row.symbol === upper);
  if (exact) return [exact];
  const search = normalize(term);
  return ascii.filter((row) => row.hex === upper || normalize(row.name).includes(search));
}
