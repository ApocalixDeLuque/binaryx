import { conversionGuides } from "./conversion-guides";
import { course } from "./learning-path";
import { lessons } from "./lessons";

export type Entry = {
  title: string;
  href: string;
  summary: string;
  group: string;
  keywords?: string;
};

export const directory = {
  href: "/herramientas",
  title: "Herramientas y guías",
  summary:
    "Busca conversores, calculadoras binarias y lecciones. Trabaja con bases de 2 a 36, texto UTF-8, bytes, lógica binaria y números IEEE 754.",
  group: "Binaryx",
};

export const utilities = [
  {
    href: "/bases-2-36",
    title: "Bases de 2 a 36",
    summary: "Convierte un número o pega una lista completa, incluso con fracciones.",
    keywords: `lote lotes batch varias líneas ternario base radix alfanumérico ${Array.from({ length: 35 }, (_, i) => i + 2).join(" ")}`,
  },
  {
    href: "/texto-binario",
    title: "Texto, binario y ASCII",
    summary: "Pasa de texto a bytes en binario, hexadecimal o decimal. Consulta la tabla ASCII.",
    keywords: "UTF-8 UTF8 Unicode emoji caracteres letras código mensajes codificar decodificar",
  },
  {
    href: "/operaciones-bit-a-bit",
    title: "Operaciones bit a bit",
    summary: "Aplica máscaras, desplaza bits y compara AND, OR, XOR y NOT con su tabla de verdad.",
    keywords: "lógica booleana bitwise shift izquierda derecha desplazamiento 64 bits",
  },
  {
    href: "/ieee-754",
    title: "Punto flotante IEEE 754",
    summary: "Separa signo, exponente y fracción de un número de 32 o 64 bits.",
    keywords:
      "float double decimal binario hexadecimal coma flotante mantisa precisión simple doble NaN infinito IEEE754",
  },
  {
    href: "/bits-y-bytes",
    title: "Bits, bytes y descargas",
    summary: "Compara MB con MiB y calcula cuánto tarda una descarga a una velocidad dada.",
    keywords:
      "almacenamiento tamaño archivo velocidad transferencia datos GB GiB TB TiB kB KiB Mbps megabytes gigabytes megabits",
  },
] as const;

export const publicEntries: Entry[] = [
  directory,
  {
    href: "/conversiones",
    title: "Conversor de bases",
    summary: "Convierte entre decimal, binario, octal y hexadecimal con pasos y verificación.",
    group: "Calculadoras",
    keywords: "fracciones C2 complemento a dos",
  },
  {
    href: "/operaciones",
    title: "Operaciones binarias",
    summary: "Suma, resta y multiplica números con signo. Revisa acarreos, Booth y punto fijo.",
    group: "Calculadoras",
    keywords: "A1 A2 C2 aritmética multiplicación desbordamiento",
  },
  ...utilities.map((tool) => ({ ...tool, group: "Calculadoras" })),
  ...conversionGuides.map(({ href, label, fromName, toName, input, output }) => ({
    href,
    title: label,
    summary: `${input} en ${fromName.toLowerCase()} equivale a ${output} en ${toName.toLowerCase()}.`,
    group: "Guías de conversión",
  })),
  { href: course.href, title: course.name, summary: course.description, group: "Curso" },
  ...lessons.map(({ slug, title, summary, sections }) => ({
    href: `/aprender/${slug}`,
    title,
    summary,
    group: "Curso",
    keywords: sections.map(({ title }) => title).join(" "),
  })),
];

export const resources: Entry[] = [
  {
    title: "Tabla de conversiones",
    href: "/aprender#tabla",
    summary: "Consulta los valores del 0 al 255 en cuatro bases.",
    group: "Consulta rápida",
    keywords: "byte equivalencias decimal binario octal hexadecimal",
  },
  {
    title: "Glosario",
    href: "/aprender#glosario",
    summary: "Busca términos como acarreo, saturación y complemento a dos.",
    group: "Consulta rápida",
    keywords: "definición significado A2 C2 signo desbordamiento",
  },
  {
    title: "Reto final",
    href: "/aprender#reto",
    summary: "Pon a prueba lo aprendido con cinco problemas y pistas.",
    group: "Consulta rápida",
    keywords: "ejercicios examen practicar práctica",
  },
];
