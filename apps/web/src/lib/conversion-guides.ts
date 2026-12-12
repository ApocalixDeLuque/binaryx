import { getBaseName, getBaseNumber, type BaseType } from "@/lib/base-conversions";

interface Example {
  from: BaseType;
  to: BaseType;
  input: string;
  output: string;
  lesson: string;
  method: string;
  steps: string[];
  referenceValues: number[];
}

const examples: Example[] = [
  {
    from: "decimal",
    to: "binary",
    input: "45",
    output: "00101101",
    lesson: "Potencias de dos",
    method:
      "Descompón el número en potencias de 2. Cada potencia que uses lleva un 1 en su posición.",
    steps: [
      "La mayor potencia de 2 que cabe en 45 es 32. Al restarla quedan 13.",
      "El 16 ya no cabe. Resta 8 y quedan 5, que puedes escribir como 4 + 1. Así, 45 = 32 + 8 + 4 + 1.",
      "En un byte, las posiciones valen 128, 64, 32, 16, 8, 4, 2 y 1. Marca 32, 8, 4 y 1 con unos y deja ceros en las demás.",
    ],
    referenceValues: [0, 1, 2, 8, 15, 16, 127, 255],
  },
  {
    from: "decimal",
    to: "octal",
    input: "493",
    output: "755",
    lesson: "Tres cifras en base 8",
    method:
      "Divide entre 8 y anota cada residuo. Cada uno ocupa una cifra octal, de derecha a izquierda.",
    steps: [
      "493 entre 8 da 61 y sobran 5. Escribe 5 en las unidades.",
      "61 entre 8 da 7 y sobran 5. Coloca ese 5 a la izquierda del anterior.",
      "El 7 ya es menor que 8 y queda al inicio. Comprueba el resultado con 7 × 64 + 5 × 8 + 5 = 493.",
    ],
    referenceValues: [0, 7, 8, 63, 64, 420, 493, 511],
  },
  {
    from: "decimal",
    to: "hexadecimal",
    input: "254",
    output: "FE",
    lesson: "Cuando el residuo es 14",
    method:
      "Divide entre 16. Para escribir los residuos del 10 al 15, usa las letras de la A a la F.",
    steps: [
      "254 entre 16 da 15 y sobran 14, porque 15 × 16 = 240.",
      "El residuo 14 corresponde a E. Es la cifra de la derecha.",
      "Como 15 es menor que 16, escribe F a la izquierda de E. Un valor más, 255, llena las dos posiciones con F.",
    ],
    referenceValues: [0, 9, 10, 15, 16, 127, 255, 256],
  },
  {
    from: "binary",
    to: "decimal",
    input: "01001011",
    output: "75",
    lesson: "Duplicar y sumar",
    method:
      "Lee los bits de izquierda a derecha. En cada paso duplica el valor acumulado y suma el bit que sigue.",
    steps: [
      "Empieza en cero. Con los primeros cuatro bits, 0100, obtienes en orden 0, 1, 2 y 4.",
      "El siguiente bit es 1, así que calculas 4 × 2 + 1 = 9. Con el siguiente 0 obtienes 9 × 2 = 18.",
      "Los dos últimos bits son unos. Calcula 18 × 2 + 1 = 37 y después 37 × 2 + 1 = 75.",
    ],
    referenceValues: [0, 1, 3, 7, 15, 31, 127, 255],
  },
  {
    from: "binary",
    to: "octal",
    input: "1101011",
    output: "153",
    lesson: "El primer grupo incompleto",
    method:
      "Agrupa los bits del entero de tres en tres desde la derecha. Cada grupo representa una cifra entre 0 y 7.",
    steps: [
      "Separa 1101011 en los grupos 1, 101 y 011. Completa el primer grupo con ceros a la izquierda para formar 001.",
      "Cada grupo tiene posiciones de valor 4, 2 y 1. Así, 001 vale 1, 101 vale 4 + 1 y 011 vale 2 + 1.",
      "Escribe las cifras 1, 5 y 3 en ese mismo orden. Los ceros que añadiste no cambian el valor.",
    ],
    referenceValues: [0, 1, 4, 7, 8, 63, 64, 511],
  },
  {
    from: "binary",
    to: "hexadecimal",
    input: "10111100",
    output: "BC",
    lesson: "Dos cifras por byte",
    method:
      "Separa el entero en grupos de cuatro bits desde la derecha. Cada grupo corresponde a una cifra hexadecimal.",
    steps: [
      "Separa el byte en 1011 y 1100. Las posiciones de cada grupo valen 8, 4, 2 y 1.",
      "El primer grupo vale 8 + 2 + 1 = 11, que se escribe B.",
      "El segundo vale 8 + 4 = 12, que se escribe C. Al unir ambas cifras obtienes BC.",
    ],
    referenceValues: [0, 9, 10, 11, 12, 15, 16, 255],
  },
  {
    from: "octal",
    to: "binary",
    input: "705",
    output: "111000101",
    lesson: "El cero intermedio",
    method:
      "Escribe tres bits por cifra octal. Los ceros intermedios mantienen las cifras en su posición.",
    steps: [
      "El 7 ocupa los tres bits porque 7 = 4 + 2 + 1. Escribe 111.",
      "El 0 del centro ocupa tres posiciones y se escribe 000. El 5 equivale a 4 + 1, así que se escribe 101.",
      "Une 111, 000 y 101. Si omites el grupo central, obtienes el valor de 75 en octal.",
    ],
    referenceValues: [0, 1, 2, 3, 4, 5, 6, 7],
  },
  {
    from: "octal",
    to: "decimal",
    input: "640",
    output: "416",
    lesson: "El valor del cero final",
    method:
      "Multiplica cada cifra por la potencia de 8 que le corresponde. La cifra de la derecha tiene peso 1.",
    steps: [
      "Las tres posiciones de 640 valen 8², 8 y 1, es decir, 64, 8 y 1.",
      "Calcula cada aporte por separado. El 6 aporta 384, el 4 aporta 32 y el 0 aporta cero unidades.",
      "Suma 384 + 32 + 0 = 416. El cero final mantiene al 4 en la posición de los ochos.",
    ],
    referenceValues: [0, 7, 8, 64, 384, 416, 420, 493],
  },
  {
    from: "octal",
    to: "hexadecimal",
    input: "725",
    output: "1D5",
    lesson: "De tres a cuatro bits",
    method:
      "Usa el binario como paso intermedio. Cambia los grupos de tres bits del octal por grupos de cuatro.",
    steps: [
      "Convierte cada cifra octal en tres bits. El 7 da 111, el 2 da 010 y el 5 da 101.",
      "Reagrupa 111010101 desde la derecha. Añade tres ceros a la izquierda y obtendrás 0001 1101 0101.",
      "Los grupos valen 1, 13 y 5. Sustituye 13 por D para escribir 1D5.",
    ],
    referenceValues: [0, 7, 8, 15, 16, 63, 255, 511],
  },
  {
    from: "hexadecimal",
    to: "binary",
    input: "A5",
    output: "10100101",
    lesson: "Cuatro bits por cifra",
    method:
      "Escribe cuatro bits por cada cifra hexadecimal. Dos cifras forman los ocho bits de un byte.",
    steps: [
      "La A vale 10. Activa las posiciones de 8 y 2 para formar 1010.",
      "El 5 vale 4 + 1. Escríbelo como 0101 para que ocupe cuatro bits.",
      "Une 1010 y 0101. El cero al inicio del segundo grupo conserva el valor de la A en el primer grupo.",
    ],
    referenceValues: [0, 1, 10, 11, 12, 13, 14, 15],
  },
  {
    from: "hexadecimal",
    to: "decimal",
    input: "2AF",
    output: "687",
    lesson: "Letras y potencias de 16",
    method:
      "Asigna a las letras los valores del 10 al 15. Multiplica cada cifra por su potencia de 16 y suma.",
    steps: [
      "En 2AF, la A vale 10 y la F vale 15. Las posiciones de izquierda a derecha valen 256, 16 y 1.",
      "Calcula 2 × 256 = 512, 10 × 16 = 160 y 15 × 1 = 15.",
      "Suma 512 + 160 + 15 = 687. La F aporta 15 unidades porque ocupa la última posición.",
    ],
    referenceValues: [0, 10, 15, 16, 127, 128, 255, 256],
  },
  {
    from: "hexadecimal",
    to: "octal",
    input: "D6",
    output: "326",
    lesson: "De cuatro a tres bits",
    method:
      "Escribe cuatro bits por cifra hexadecimal y reagrúpalos de tres en tres desde la derecha.",
    steps: [
      "La D representa 13, que se escribe 1101 en binario. El 6 ocupa el grupo 0110.",
      "Une los grupos para obtener 11010110. Añade un cero a la izquierda y separa los bits en 011 010 110.",
      "Los grupos valen 3, 2 y 6. Al unir esas cifras obtienes 326 en base 8.",
    ],
    referenceValues: [0, 8, 15, 16, 63, 64, 127, 255],
  },
];

export const conversionGuides = examples.map((example) => {
  const fromName = getBaseName(example.from);
  const toName = getBaseName(example.to);
  const label = `${fromName} a ${toName.toLowerCase()}`;
  const slug = label.toLowerCase().replaceAll(" ", "-");
  return {
    ...example,
    fromName,
    toName,
    label,
    slug,
    description: `${example.input} en ${fromName.toLowerCase()} equivale a ${example.output} en ${toName.toLowerCase()}. ${example.method}`,
    href: `/conversiones/${slug}` as const,
  };
});

export type ConversionGuide = (typeof conversionGuides)[number];

export function getEquivalences({ from, to, referenceValues }: ConversionGuide) {
  const bitWidths = { binary: 1, decimal: 8, octal: 3, hexadecimal: 4 };
  const fromWidth = from === "binary" ? bitWidths[to] : 0;
  const toWidth = to === "binary" ? bitWidths[from] : 0;
  return referenceValues.map((value) => ({
    input: value.toString(getBaseNumber(from)).toUpperCase().padStart(fromWidth, "0"),
    output: value.toString(getBaseNumber(to)).toUpperCase().padStart(toWidth, "0"),
  }));
}
