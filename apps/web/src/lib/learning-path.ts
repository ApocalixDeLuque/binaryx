import { lessons } from "./lessons";
import { pageMetadata } from "./seo";

export const topics = lessons.map(({ slug, title, questions }) => ({
  slug,
  title,
  total: questions.length,
}));

export const course = {
  name: "Aprende binario",
  href: "/aprender",
  description:
    "Aprende a leer bits, convertir entre bases y calcular con signo y punto fijo. Practica con ejemplos y consulta la tabla de equivalencias del 0 al 255.",
};

export const courseMetadata = pageMetadata(
  course.href,
  "Aprende binario desde cero",
  course.description,
);

const searchTitles: Record<string, string> = {
  bits: "Bits y bytes en binario con ejemplos",
  bases: "Sistemas de numeración y valor posicional",
  conversiones: "Cómo pasar de decimal a binario y viceversa",
  "octal-y-hexadecimal": "Octal y hexadecimal por grupos de bits",
  fracciones: "Fracciones binarias y redondeo",
  "numeros-con-signo": "Números binarios con signo y complemento a dos",
  "suma-y-resta": "Suma y resta en binario con acarreo",
  multiplicacion: "Multiplicación binaria y algoritmo de Booth",
  "punto-fijo": "Aritmética en punto fijo y saturación",
  bytes: "Orden de bytes, little-endian y big-endian",
};

export function lessonMetadata(lesson: (typeof lessons)[number]) {
  return pageMetadata(
    `/aprender/${lesson.slug}`,
    searchTitles[lesson.slug] ?? lesson.title,
    lesson.summary,
  );
}
