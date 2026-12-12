export type Lesson = {
  slug: string;
  title: string;
  summary: string;
  sections: {
    title: string;
    body: string[];
    steps?: string[];
    table?: {
      caption: string;
      columns: string[];
      rows: string[][];
    };
  }[];
  tool: { href: string; label: string };
  guide?: string;
  questions: {
    prompt: string;
    answers: string[];
    correct: number;
    explanation: string;
    hint: string;
  }[];
};

export const lessons: readonly Lesson[] = [
  {
    slug: "bits",
    title: "Bits y bytes",
    summary: "¿Por qué 00101101 vale 45 si solo tiene cuatro unos?",
    sections: [
      {
        title: "Cuenta desde cero",
        body: [
          "Un bit es una cifra binaria. Puede ser 0 o 1. Para contar hasta dos necesitas otra posición.",
          "Cuando se acaban las cifras, vuelve a 0 y suma 1 a la izquierda. En binario eso pasa después del 1, como en decimal después del 9.",
        ],
        table: {
          caption: "Todas las combinaciones de dos bits",
          columns: ["Binario", "Decimal", "Cómo se forma"],
          rows: [
            ["00", "0", "0 + 0"],
            ["01", "1", "0 + 1"],
            ["10", "2", "2 + 0"],
            ["11", "3", "2 + 1"],
          ],
        },
      },
      {
        title: "El peso de cada bit",
        body: [
          "Un byte reúne ocho bits. En un entero sin signo, la posición de la derecha vale 1. Cada posición hacia la izquierda vale el doble. Ese valor se llama peso.",
          "Un 1 aporta el peso de su posición. Un 0 reserva el lugar y aporta cero.",
        ],
        steps: [
          "Escribe 00101101 y numera sus posiciones de derecha a izquierda, empezando en 0.",
          "Busca los unos en las posiciones 5, 3, 2 y 0. Sus pesos son 32, 8, 4 y 1.",
          "Suma 32 + 8 + 4 + 1 = 45. Si cambias el último bit a 0, quitas una unidad y quedan 44.",
        ],
        table: {
          caption: "Aportes de 00101101",
          columns: ["Posición", "Peso", "Bit", "Aporte"],
          rows: [
            ["7", "128", "0", "0"],
            ["6", "64", "0", "0"],
            ["5", "32", "1", "32"],
            ["4", "16", "0", "0"],
            ["3", "8", "1", "8"],
            ["2", "4", "1", "4"],
            ["1", "2", "0", "0"],
            ["0", "1", "1", "1"],
          ],
        },
      },
      {
        title: "¿Cuántos valores caben?",
        body: [
          "Cada bit nuevo duplica las combinaciones. Con ocho bits hay 2⁸ = 256. La expresión 2⁸ se lee «dos a la octava» y significa 2 × 2 × 2 × 2 × 2 × 2 × 2 × 2.",
          "Al contar desde 0, el valor 255 ocupa el último lugar. En un byte sin signo, 00000000 vale 0 y 11111111 vale 255.",
        ],
      },
    ],
    tool: {
      href: "/conversiones?from=binary&to=decimal&input=00101101",
      label: "Leer 00101101 en decimal",
    },
    guide: "/conversiones/binario-a-decimal",
    questions: [
      {
        prompt: "¿Qué número sigue a 01 si cuentas en binario con dos bits?",
        answers: ["11", "10", "02"],
        correct: 1,
        hint: "La cifra de la derecha ya llegó a su valor máximo.",
        explanation:
          "El último 1 vuelve a 0 y sumas uno en la posición que vale 2. Así pasas de 01 a 10.",
      },
      {
        prompt: "¿Cuánto vale 00101000 sin signo?",
        answers: ["40", "20", "48"],
        correct: 0,
        hint: "Empieza con peso 1 a la derecha. Duplica el peso incluso cuando pases por un cero.",
        explanation: "Los unos están en las posiciones 5 y 3. Aportan 32 + 8 = 40.",
      },
      {
        prompt: "¿Cuál es el mayor entero sin signo que cabe en tres bits?",
        answers: ["3", "8", "7"],
        correct: 2,
        hint: "Pon un 1 en cada posición y suma los tres pesos.",
        explanation:
          "111 vale 4 + 2 + 1 = 7. Hay ocho combinaciones porque también cuentas el cero.",
      },
    ],
  },
  {
    slug: "bases",
    title: "Cómo leer una base",
    summary: "La escritura 10 puede representar dos, ocho, diez o dieciséis.",
    sections: [
      {
        title: "¿Qué significa 10?",
        body: [
          "La base indica cuántas cifras distintas puedes usar. Cuando sumas uno a la última cifra disponible, escribes 10. Eso significa un grupo del tamaño de la base y cero unidades.",
          "El número pequeño a la derecha, llamado subíndice, indica la base. Lee 10₂ como «uno cero en base dos». En el conversor elige la base y escribe solo las cifras.",
        ],
        table: {
          caption: "Un grupo completo en cada base",
          columns: ["Sistema", "Cifras", "Última + 1", "Valor decimal"],
          rows: [
            ["Binario", "0 y 1", "1₂ + 1₂ = 10₂", "2"],
            ["Octal", "0 a 7", "7₈ + 1₈ = 10₈", "8"],
            ["Decimal", "0 a 9", "9₁₀ + 1₁₀ = 10₁₀", "10"],
            ["Hexadecimal", "0 a 9 y A a F", "F₁₆ + 1₁₆ = 10₁₆", "16"],
          ],
        },
      },
      {
        title: "De unidades a grupos",
        body: [
          "La última cifra de un entero cuenta unidades. A cada paso hacia la izquierda, multiplica el peso por la base.",
        ],
        steps: [
          "En 101₂, los pesos de derecha a izquierda son 1, 2 y 4. Suma 1 + 0 + 4 = 5.",
          "En 101₈, los pesos son 1, 8 y 64. Las mismas cifras ahora suman 1 + 0 + 64 = 65.",
          "Comprueba que cada cifra sea válida. Para escribir ocho en octal usas 10₈ porque la cifra 8 queda fuera de esa base.",
        ],
      },
      {
        title: "Ceros a la izquierda",
        body: [
          "En un entero sin signo, 101₂ y 00000101₂ valen 5. Los ceros iniciales muestran que reservaste ocho bits.",
          "Si agregas un cero a la derecha, cada cifra pasa a una posición de doble peso. Por eso 1010₂ vale 10 en decimal.",
        ],
      },
    ],
    tool: {
      href: "/conversiones?from=hexadecimal&to=decimal&input=10",
      label: "Comprobar cuánto vale 10₁₆",
    },
    guide: "/conversiones/hexadecimal-a-decimal",
    questions: [
      {
        prompt: "¿En qué base 10 representa ocho unidades?",
        answers: ["Binaria", "Decimal", "Octal"],
        correct: 2,
        hint: "En 10, la cifra de la izquierda cuenta un grupo completo.",
        explanation:
          "Un grupo de ocho y cero unidades se escribe 10₈. En base dos, el mismo par de cifras vale dos.",
      },
      {
        prompt: "¿Cuál de estos números usa solo cifras válidas en su base?",
        answers: ["128₈", "1F₁₆", "102₂"],
        correct: 1,
        hint: "Revisa la última cifra de cada opción y compárala con las permitidas.",
        explanation:
          "La F representa 15 en hexadecimal. En octal las cifras llegan hasta 7 y en binario hasta 1.",
      },
      {
        prompt: "¿Qué entero sin signo tiene el mismo valor que 110₂?",
        answers: ["00000110₂", "1100₂", "10010₂"],
        correct: 0,
        hint: "Observa si los unos conservan su distancia al extremo derecho.",
        explanation: "Los pesos 4 y 2 siguen ocupados en 00000110₂. En 1100₂ pasan a 8 y 4.",
      },
    ],
  },
  {
    slug: "conversiones",
    title: "Entre decimal y binario",
    summary: "Escribe 22 en binario con divisiones y comprueba el resultado al volver a decimal.",
    sections: [
      {
        title: "Divide entre dos",
        body: [
          "Al repartir un entero en pares, el cociente indica cuántos pares formas y el residuo indica si sobra una unidad. Ese residuo es el bit de la derecha.",
        ],
        steps: [
          "Divide 22 entre 2. Obtienes 11 pares exactos, así que el primer residuo es 0.",
          "Usa el cociente como siguiente dividendo. De 11 salen 5 pares y sobra 1 porque 11 = 2 × 5 + 1.",
          "Repite hasta que el cociente sea 0. Cada residuo nuevo va a la izquierda del anterior.",
        ],
        table: {
          caption: "Los bits de 22, uno por división",
          columns: ["Dividendo", "Cociente", "Residuo", "Bits reunidos"],
          rows: [
            ["22", "11", "0", "0"],
            ["11", "5", "1", "10"],
            ["5", "2", "1", "110"],
            ["2", "1", "0", "0110"],
            ["1", "0", "1", "10110"],
          ],
        },
      },
      {
        title: "Lee los residuos al revés",
        body: [
          "El primer residuo cuenta unidades, el segundo cuenta pares y el tercero cuenta grupos de cuatro. Por eso lees la columna de residuos de abajo hacia arriba.",
          "Obtienes 10110₂. Si leyeras de arriba hacia abajo tendrías 01101₂, que vale 13. Para escribir 22 en un byte, agrega tres ceros a la izquierda y queda 00010110₂.",
        ],
      },
      {
        title: "Duplica y suma",
        body: [
          "Para volver a decimal, empieza en 0 y avanza de izquierda a derecha. Cada bit nuevo duplica el peso de lo que ya leíste y aporta su propio valor.",
        ],
        table: {
          caption: "Comprobación de 10110₂",
          columns: ["Bits leídos", "Cálculo decimal", "Total"],
          rows: [
            ["1", "0 × 2 + 1", "1"],
            ["10", "1 × 2 + 0", "2"],
            ["101", "2 × 2 + 1", "5"],
            ["1011", "5 × 2 + 1", "11"],
            ["10110", "11 × 2 + 0", "22"],
          ],
        },
      },
    ],
    tool: {
      href: "/conversiones?from=decimal&to=binary&input=22&bits=8",
      label: "Convertir 22 a ocho bits",
    },
    guide: "/conversiones/decimal-a-binario",
    questions: [
      {
        prompt: "Al dividir 27 entre 2, ¿qué cociente y residuo obtienes?",
        answers: ["14 y 1", "13 y 1", "13 y 0"],
        correct: 1,
        hint: "Busca el mayor número par que no pase de 27 y cuenta sus pares.",
        explanation: "Con 13 pares reúnes 26 y sobra 1. El bit de las unidades de 27 es 1.",
      },
      {
        prompt: "Los residuos de 18 salen en el orden 0, 1, 0, 0, 1. ¿Cómo escribes 18 en binario?",
        answers: ["01001", "10001", "10010"],
        correct: 2,
        hint: "El primer residuo ocupa la posición de las unidades.",
        explanation: "Al leer desde el último residuo obtienes 10010. Los unos suman 16 + 2 = 18.",
      },
      {
        prompt: "¿Cuánto vale 11010₂ en decimal?",
        answers: ["26", "13", "22"],
        correct: 0,
        hint: "Al procesar los tres primeros bits, 110, ya llevas 6. Aún faltan dos bits.",
        explanation:
          "El siguiente 1 da 6 × 2 + 1 = 13. El último 0 también cuenta y duplica el total a 26.",
      },
    ],
  },
  {
    slug: "octal-y-hexadecimal",
    title: "Octal y hexadecimal",
    summary: "Convierte grupos de bits en cifras octales o hexadecimales sin pasar por decimal.",
    sections: [
      {
        title: "Tres o cuatro bits",
        body: [
          "Tres bits dan 2³ = 8 combinaciones, una por cifra octal. Cuatro bits dan 2⁴ = 16, una por cifra hexadecimal. Las letras A a F representan los valores del 10 al 15.",
        ],
        table: {
          caption: "Equivalencias de un grupo de bits",
          columns: ["Decimal", "Binario", "Octal", "Hexadecimal"],
          rows: [
            ["0", "0000", "0", "0"],
            ["1", "0001", "1", "1"],
            ["2", "0010", "2", "2"],
            ["3", "0011", "3", "3"],
            ["4", "0100", "4", "4"],
            ["5", "0101", "5", "5"],
            ["6", "0110", "6", "6"],
            ["7", "0111", "7", "7"],
            ["8", "1000", "10", "8"],
            ["9", "1001", "11", "9"],
            ["10", "1010", "12", "A"],
            ["11", "1011", "13", "B"],
            ["12", "1100", "14", "C"],
            ["13", "1101", "15", "D"],
            ["14", "1110", "16", "E"],
            ["15", "1111", "17", "F"],
          ],
        },
      },
      {
        title: "Agrupa desde el punto",
        body: [
          "El punto separa el entero de la fracción. Desde ahí forma grupos hacia la izquierda en el entero y hacia la derecha en la fracción. Completa con ceros en los extremos exteriores.",
        ],
        steps: [
          "Parte de 101101.101₂. Para octal, separa 101 101.101. Cada grupo 101 vale 5, así que obtienes 55.5₈.",
          "Para hexadecimal, separa 10 1101.101. Faltan dos bits al inicio y uno al final.",
          "Completa 0010 1101.1010. Los grupos valen 2, 13 y 10. Escribe 2D.A₁₆.",
        ],
      },
      {
        title: "Recupera los bits",
        body: [
          "Para volver a binario, sustituye cada cifra por su grupo completo. En octal usa tres bits por cifra, incluso para el cero.",
        ],
        steps: [
          "En 2D.A₁₆, cambia 2 por 0010, D por 1101 y A por 1010.",
          "Une los grupos sin mover el punto. De 00101101.1010₂ puedes quitar los dos ceros iniciales y el cero final de la fracción para recuperar 101101.101₂.",
        ],
      },
    ],
    tool: {
      href: "/conversiones?from=binary&to=hexadecimal&input=101101.101",
      label: "Convertir 101101.101₂ a hexadecimal",
    },
    guide: "/conversiones/octal-a-hexadecimal",
    questions: [
      {
        prompt: "¿Cómo escribes 11010₂ en octal?",
        answers: ["32₈", "62₈", "1A₈"],
        correct: 0,
        hint: "Separa tres bits desde la derecha. Al grupo que queda le falta un cero.",
        explanation:
          "Los grupos 011 y 010 valen 3 y 2. Si empiezas por la izquierda, cambias el peso de los bits.",
      },
      {
        prompt: "¿Qué ocho bits corresponden a E3₁₆?",
        answers: ["11010011", "11101100", "11100011"],
        correct: 2,
        hint: "E vale 14. Reserva cuatro bits completos para el 3.",
        explanation: "E se escribe 1110 y 3 se escribe 0011. Al unirlos obtienes 11100011.",
      },
      {
        prompt: "¿Cómo se escribe 11.01₂ en hexadecimal?",
        answers: ["3.1₁₆", "3.4₁₆", "C.4₁₆"],
        correct: 1,
        hint: "Completa cuatro bits a cada lado sin insertar ceros junto al punto.",
        explanation:
          "El entero queda 0011 y la fracción 0100. Así se conserva el valor de un cuarto después del punto.",
      },
    ],
  },
  {
    slug: "fracciones",
    title: "Fracciones binarias",
    summary:
      "0.625 tiene una escritura binaria exacta de tres bits después del punto. Para 0.1 los bits se repiten.",
    sections: [
      {
        title: "Mitades, cuartos y octavos",
        body: [
          "A la derecha del punto, cada posición vale la mitad de la anterior. Un exponente negativo indica que divides entre la potencia correspondiente. Por ejemplo, 2⁻³ = 1/2³ = 1/8.",
          "En 0.101₂ hay un medio y un octavo. Suma 0.5 + 0.125 = 0.625. El cero del centro mantiene libre el lugar de los cuartos.",
        ],
        table: {
          caption: "Pesos después del punto",
          columns: ["Binario", "Potencia", "Fracción", "Decimal"],
          rows: [
            ["0.1", "2⁻¹", "1/2", "0.5"],
            ["0.01", "2⁻²", "1/4", "0.25"],
            ["0.001", "2⁻³", "1/8", "0.125"],
            ["0.0001", "2⁻⁴", "1/16", "0.0625"],
          ],
        },
      },
      {
        title: "Multiplica la fracción",
        body: [
          "Para pasar de decimal a binario, multiplica la fracción por 2. Anota la parte entera del resultado como siguiente bit y vuelve a multiplicar solo lo que queda después del punto.",
        ],
        steps: [
          "0.625 × 2 = 1.25. Anota 1 y conserva 0.25.",
          "0.25 × 2 = 0.5. Anota 0 y conserva 0.5.",
          "0.5 × 2 = 1. Ya no queda fracción. Lee los bits en el orden en que salieron y obtienes 0.101₂.",
        ],
      },
      {
        title: "Cuando la fracción se repite",
        body: [
          "Al duplicar 0.1 obtienes 0.2. Las fracciones siguientes son 0.4, 0.8, 0.6 y otra vez 0.2. A partir de ahí se repiten los mismos pasos.",
          "El primer bit es 0 y después se repite 0011. Así, 0.1₁₀ = 0.0001100110011…₂. Si cortas después de cuatro bits, queda 0.0001₂. Para redondear, compara su distancia a 0.1 con la del siguiente valor, 0.0010₂.",
        ],
        table: {
          caption: "Aproximaciones de 0.1 con cuatro bits",
          columns: ["Método", "Binario", "Decimal", "Distancia a 0.1"],
          rows: [
            ["Cortar", "0.0001", "0.0625", "0.0375"],
            ["Al más cercano", "0.0010", "0.125", "0.025"],
          ],
        },
      },
    ],
    tool: {
      href: "/conversiones?from=decimal&to=binary&input=0.625",
      label: "Convertir 0.625 a binario",
    },
    questions: [
      {
        prompt: "¿Cuánto vale 10.011₂ en decimal?",
        answers: ["2.75", "2.625", "2.375"],
        correct: 2,
        hint: "El primer bit después del punto es cero. Revisa los pesos de los dos siguientes.",
        explanation:
          "El entero vale 2. Los unos de la fracción aportan 1/4 y 1/8, así que el total es 2.375.",
      },
      {
        prompt: "¿Qué fracción binaria equivale a 0.75 en decimal?",
        answers: ["0.11₂", "0.011₂", "0.101₂"],
        correct: 0,
        hint: "Duplica 0.75 y vuelve a duplicar solo la parte fraccionaria del resultado.",
        explanation:
          "0.75 × 2 = 1.5 y 0.5 × 2 = 1. Los dos productos dan un 1 como parte entera y ya no sobra fracción.",
      },
      {
        prompt: "Si solo caben dos bits de fracción, ¿qué valor queda más cerca de 0.3?",
        answers: ["0.00₂", "0.01₂", "0.10₂"],
        correct: 1,
        hint: "Con dos bits, los valores avanzan en pasos de un cuarto. Compara las distancias a 0.3.",
        explanation:
          "0.01₂ vale 0.25, a solo 0.05 de 0.3. El siguiente valor es 0.5 y queda a 0.2.",
      },
    ],
  },
  {
    slug: "numeros-con-signo",
    title: "Números con signo",
    summary: "Los mismos cuatro bits, 1011, pueden valer 11, −3, −4 o −5 según cómo los leas.",
    sections: [
      {
        title: "Tres formas de guardar −5",
        body: [
          "Fija primero el ancho. En cuatro bits, +5 se escribe 0101. Para obtener −5 en signo y magnitud, cambia solo el primer bit de la izquierda, el bit de signo.",
          "En complemento a uno (C1 o A1), invierte cada bit de 0101. En complemento a dos (C2 o A2), suma 1 al resultado de invertirlos. C2 tiene un solo cero y deja espacio para un valor negativo más.",
        ],
        table: {
          caption: "Representaciones de cuatro bits",
          columns: ["Formato", "−5", "Cero", "Rango"],
          rows: [
            ["Signo y magnitud", "1101", "0000 y 1000", "−7 a 7"],
            ["C1", "1010", "0000 y 1111", "−7 a 7"],
            ["C2", "1011", "0000", "−8 a 7"],
          ],
        },
      },
      {
        title: "El peso del signo",
        body: [
          "En C2, el bit izquierdo tiene peso negativo. Con cuatro bits, los pesos son −8, 4, 2 y 1. El mínimo es 1000 y el máximo es 0111.",
          "Para n bits, el rango va de −2ⁿ⁻¹ a 2ⁿ⁻¹ − 1. Con ocho bits va de −128 a 127.",
        ],
        steps: [
          "Lee 1011 sin signo y suma 8 + 2 + 1 = 11. En signo y magnitud, el 1 inicial pone signo negativo a 011 y obtienes −3.",
          "En C1 invierte 1011 para recuperar la magnitud 0100. El valor es −4.",
          "En C2 suma los pesos con signo. Obtienes −8 + 2 + 1 = −5. Como el bit de signo es 1, también puedes restar 2⁴ al valor sin signo y obtienes 11 − 16 = −5.",
        ],
      },
      {
        title: "Amplía sin cambiar el valor",
        body: [
          "Para extender un número en C2, repite su bit de signo a la izquierda hasta llenar el nuevo ancho. Así, 0101 pasa a 00000101 y conserva el valor 5.",
        ],
        steps: [
          "Para ampliar 1011 a ocho bits, añade cuatro unos. Obtienes 11111011.",
          "Comprueba el valor invirtiendo los ocho bits y sumando 1. De 00000100 pasas a 00000101, así que el original vale −5.",
          "Con cuatro ceros delante habrías escrito 00001011, que vale +11.",
        ],
      },
    ],
    tool: {
      href: "/conversiones?from=decimal&to=binary&input=-5&signed=1&bits=8",
      label: "Representar −5 en C2",
    },
    guide: "/conversiones/decimal-a-binario",
    questions: [
      {
        prompt: "Si +6 es 0110, ¿cómo se escribe −6 en complemento a uno?",
        answers: ["1001", "1010", "1110"],
        correct: 0,
        hint: "En C1 cambia cada 0 por 1 y cada 1 por 0.",
        explanation:
          "Al invertir 0110 obtienes 1001. Sumar una unidad más daría 1010, la representación en C2.",
      },
      {
        prompt: "¿Cuál es el mínimo en C2 con cinco bits?",
        answers: ["−15", "−16", "−32"],
        correct: 1,
        hint: "Escribe un 1 seguido de cuatro ceros y calcula el peso del bit izquierdo.",
        explanation:
          "En 10000 solo aporta el bit de signo. Su peso es −2⁴ = −16 y el máximo positivo es 01111, que vale 15.",
      },
      {
        prompt: "¿Cómo amplías 1101 de cuatro a ocho bits en C2?",
        answers: ["00001101", "11010000", "11111101"],
        correct: 2,
        hint: "Conserva los cuatro bits a la derecha y copia el signo en los lugares nuevos.",
        explanation:
          "1101 vale −8 + 4 + 1 = −3. Al repetir el 1 inicial, 11111101 conserva ese valor.",
      },
    ],
  },
  {
    slug: "suma-y-resta",
    title: "Suma y resta",
    summary: "Una suma puede salir del rango con signo aunque el acarreo final sea cero.",
    sections: [
      {
        title: "Suma columna por columna",
        body: [
          "Empieza por la derecha. Si al sumar dos bits obtienes 2, escribe 0 y lleva 1 a la izquierda. Ese 1 se llama acarreo. Súmalo junto con los bits de la siguiente columna. Si el total es 3, escribe 1 y lleva 1.",
          "Para sumar 0101 + 0011, empieza sin acarreo. Cada fila calcula un bit. Lee la columna «Escribe» de abajo hacia arriba para obtener 1000.",
        ],
        table: {
          caption: "Suma de 0101 y 0011",
          columns: ["Posición", "Bits + acarreo", "Escribe", "Lleva"],
          rows: [
            ["0", "1 + 1 + 0", "0", "1"],
            ["1", "0 + 1 + 1", "0", "1"],
            ["2", "1 + 0 + 1", "0", "1"],
            ["3", "0 + 0 + 1", "1", "0"],
          ],
        },
      },
      {
        title: "Acarreo y desbordamiento",
        body: [
          "La bandera C vale 1 cuando sale un acarreo de la última columna. La bandera V vale 1 cuando la suma en C2 queda fuera del rango. Lo detectas si sumas dos números del mismo signo y el resultado guardado cambia de signo.",
          "En cuatro bits, 5 + 3 da 8 sin signo. En C2 el máximo es 7, así que el patrón 1000 se lee como −8. Hay desbordamiento aunque el acarreo final sea 0.",
        ],
        table: {
          caption: "Banderas en sumas de cuatro bits",
          columns: ["Suma", "Bits guardados", "C", "V"],
          rows: [
            ["0101 + 0011", "1000", "0", "1"],
            ["1111 + 0001", "0000", "1", "0"],
            ["1000 + 1000", "0000", "1", "1"],
          ],
        },
      },
      {
        title: "Resta sumando el opuesto",
        body: [
          "Para calcular 5 − 3, suma 5 y −3 en C2. En la calculadora, el formato 4.0 reserva cuatro bits para el entero con signo y ninguno para la fracción.",
        ],
        steps: [
          "Escribe 3 como 0011. Invierte los bits para obtener 1100 y suma 1. El resultado 1101 representa −3.",
          "Suma 0101 + 1101 = 1 0010. El primer 1 es el acarreo que sale del ancho elegido.",
          "Conserva 0010, que vale 2. Aquí C = 1 y V = 0. La suma de dos números de signos opuestos cabe en el rango.",
        ],
      },
    ],
    tool: { href: "/operaciones?a=5&b=-3&format=4.0", label: "Calcular 5 + (−3)" },
    questions: [
      {
        prompt: "Una columna contiene dos unos y recibe un acarreo de 1. ¿Qué haces?",
        answers: ["Escribo 0 y llevo 1", "Escribo 1 y llevo 0", "Escribo 1 y llevo 1"],
        correct: 2,
        hint: "Expresa el total de la columna en dos bits.",
        explanation:
          "1 + 1 + 1 suma tres, que se escribe 11₂. El bit derecho se queda y el izquierdo pasa a la siguiente columna.",
      },
      {
        prompt: "En cuatro bits, ¿qué banderas produce 0111 + 0001?",
        answers: ["C = 0, V = 1", "C = 1, V = 0", "C = 1, V = 1"],
        correct: 0,
        hint: "Comprueba por separado si aparece un quinto bit y si cabe el resultado de 7 + 1 en C2.",
        explanation:
          "1000 ocupa cuatro bits, así que C = 0. Dos positivos dieron un patrón negativo en C2, por eso V = 1.",
      },
      {
        prompt: "¿Qué queda al calcular 2 − 5 en C2 con cuatro bits?",
        answers: ["0011", "1101", "1011"],
        correct: 1,
        hint: "Obtén el opuesto de 0101 y súmalo a 0010.",
        explanation:
          "El opuesto de 0101 es 1011. La suma 0010 + 1011 da 1101, que vale −8 + 4 + 1 = −3.",
      },
    ],
  },
  {
    slug: "multiplicacion",
    title: "Multiplicación binaria y Booth",
    summary:
      "Calcula 3 × 5 con productos parciales y sigue los registros de Booth para resolver 3 × (−5).",
    sections: [
      {
        title: "Productos parciales",
        body: [
          "En 101₂ × 11₂, lee 11 de derecha a izquierda. Por cada 1 copia 101 y por cada 0 escribe ceros. Desplaza cada fila un lugar más a la izquierda para duplicar su peso.",
        ],
        steps: [
          "El 1 de las unidades aporta una copia de 101. Escribe 0101.",
          "El siguiente 1 vale dos unidades. Desplaza 101 un lugar y obtienes 1010.",
          "Suma 0101 + 1010 = 1111₂. Sin signo, el resultado vale 15.",
        ],
      },
      {
        title: "Las reglas de Booth",
        body: [
          "Booth multiplica enteros en C2. Usa registros, grupos de bits que guardan valores durante el cálculo. Q guarda el primer factor, M el segundo y A acumula las sumas y restas.",
          "Empieza con A en cero y un bit extra Q₋₁ en 0. Mira el último bit de Q, llamado Q₀, junto con Q₋₁. El par indica qué hacer antes de desplazar.",
        ],
        table: {
          caption: "Decisión antes de cada desplazamiento",
          columns: ["Q₀Q₋₁", "Acción sobre A"],
          rows: [
            ["00", "Conserva A"],
            ["01", "Suma M"],
            ["10", "Resta M"],
            ["11", "Conserva A"],
          ],
        },
      },
      {
        title: "Registros de 3 × (−5)",
        body: [
          "Usa cuatro bits por factor. Empieza con Q = 0011, M = 1011 y A = 0000. En cada paso, después de la acción, desplaza juntos A, Q y Q₋₁ un lugar a la derecha.",
        ],
        steps: [
          "El par inicial es 10. Calcula A − M = 0 − (−5) = 5. Antes del desplazamiento tienes 0101 0011 0.",
          "Copia el signo de A a la izquierda. El último bit de A entra en Q y el último de Q pasa a Q₋₁. Queda 0010 1001 1.",
          "Repite hasta completar un paso por bit de Q. Une A y Q finales sin el bit extra. El producto 11110001 vale 241 − 256 = −15 en C2.",
        ],
        table: {
          caption: "Registros después de cada desplazamiento",
          columns: ["Paso", "Par inicial", "Acción", "A", "Q", "Q₋₁"],
          rows: [
            ["1", "10", "A − M", "0010", "1001", "1"],
            ["2", "11", "Sin cambio", "0001", "0100", "1"],
            ["3", "01", "A + M", "1110", "0010", "0"],
            ["4", "00", "Sin cambio", "1111", "0001", "0"],
          ],
        },
      },
    ],
    tool: { href: "/operaciones?a=3&b=-5&format=4.0&op=mul", label: "Seguir 3 × (−5) con Booth" },
    questions: [
      {
        prompt: "¿Cuánto es 101₂ × 100₂ sin signo?",
        answers: ["1010₂", "10100₂", "1111₂"],
        correct: 1,
        hint: "Identifica cuántos lugares separan el único 1 de 100₂ de las unidades.",
        explanation:
          "El 1 tiene peso 4. Desplaza 101 dos lugares a la izquierda y obtienes 10100₂, que vale 20.",
      },
      {
        prompt: "En Booth, Q termina en 0 y Q₋₁ vale 1. ¿Qué haces antes de desplazar?",
        answers: ["Conservo A", "Resto M de A", "Sumo M a A"],
        correct: 2,
        hint: "Forma el par colocando primero el último bit de Q y después el bit extra.",
        explanation:
          "El par 01 indica A + M. Si inviertes el orden y lees 10, aplicarías la resta.",
      },
      {
        prompt: "Antes de desplazar tienes A = 1101, Q = 0010 y Q₋₁ = 1. ¿Qué queda después?",
        answers: ["1110 1001 0", "0110 1001 0", "1110 0001 1"],
        correct: 0,
        hint: "Repite el signo de A y deja que su último bit cruce al primer lugar de Q.",
        explanation:
          "El desplazamiento conserva el 1 del signo. El último 1 de A entra en Q y el 0 final de Q pasa a Q₋₁.",
      },
    ],
  },
  {
    slug: "punto-fijo",
    title: "Punto fijo",
    summary:
      "Guarda −1.25 como un entero y decide cómo redondear un producto que queda entre dos valores.",
    sections: [
      {
        title: "Qué significa I.F",
        body: [
          "En Binaryx, I cuenta los bits de la parte entera, incluido el signo, y F cuenta los de la fracción. El formato 4.2 usa seis bits en total. El punto queda fijo y no ocupa un bit.",
          "La escala es 2 elevado a F. Con dos bits fraccionarios vale 4. Para guardar un valor exacto multiplícalo por 4. Para leerlo, interpreta los seis bits en C2 y divide entre 4.",
        ],
        table: {
          caption: "Valores del formato 4.2",
          columns: ["Bits con punto", "Entero en C2", "Valor decimal"],
          rows: [
            ["1000.00", "−32", "−8"],
            ["1110.11", "−5", "−1.25"],
            ["0000.01", "1", "0.25"],
            ["0001.10", "6", "1.5"],
            ["0111.11", "31", "7.75"],
          ],
        },
      },
      {
        title: "Multiplica y recupera la escala",
        body: [
          "Cada factor ya incluye la escala 4. Su producto lleva una escala de 4 × 4 = 16. Para guardarlo otra vez en 4.2, divide el producto de los enteros entre 4 y redondea.",
        ],
        steps: [
          "Para −1.25 × 1.5, guarda −1.25 × 4 = −5 y 1.5 × 4 = 6.",
          "Multiplica los enteros. El producto es −30 y su valor exacto es −30 ÷ 16 = −1.875.",
          "Vuelve a la escala 4. La operación −30 ÷ 4 da −7.5, justo entre −8 y −7. El modo «Al más cercano» de Binaryx elige el mayor en los empates.",
          "Guarda −7 como 111001. Al leerlo, −7 ÷ 4 = −1.75.",
        ],
        table: {
          caption: "Empate en −7.5",
          columns: ["Modo", "Entero", "Valor guardado"],
          rows: [
            ["Al más cercano", "−7", "−1.75"],
            ["Empates lejos de cero", "−8", "−2"],
            ["Hacia cero", "−7", "−1.75"],
            ["Hacia abajo", "−8", "−2"],
          ],
        },
      },
      {
        title: "Cuándo se satura",
        body: [
          "El formato 4.2 avanza en pasos de 0.25 y cubre de −8 a 7.75. Si el producto redondeado sale del rango, Binaryx lo limita al extremo más cercano. Eso se llama saturación.",
          "Por ejemplo, 3 × 3 da 9. Haría falta guardar 9 × 4 = 36, pero el máximo es 31. Se guarda 011111 y el valor queda en 31 ÷ 4 = 7.75.",
        ],
      },
    ],
    tool: {
      href: "/operaciones?a=-1.25&b=1.5&format=4.2&op=mul",
      label: "Multiplicar −1.25 × 1.5 en 4.2",
    },
    questions: [
      {
        prompt: "En formato 3.3, ¿qué entero representa el valor 1.25?",
        answers: ["5", "8", "10"],
        correct: 2,
        hint: "Usa el número de bits a la derecha del punto para calcular la escala.",
        explanation:
          "Tres bits fraccionarios dan escala 2³ = 8. Para guardar 1.25 multiplicas 1.25 × 8 = 10.",
      },
      {
        prompt: "En 4.2, ¿cuánto queda de 0.75 × 0.5 al redondear hacia cero?",
        answers: ["0.25", "0.5", "0.375"],
        correct: 0,
        hint: "Expresa el producto en cuartos y conserva solo los cuartos completos.",
        explanation:
          "El producto exacto, 0.375, equivale a 1.5 cuartos. Al descartar la fracción queda un cuarto, que vale 0.25.",
      },
      {
        prompt: "En 4.2, ¿qué valor guarda la multiplicación (−3) × 3 con saturación?",
        answers: ["−9", "−8", "7.75"],
        correct: 1,
        hint: "Compara el producto con el valor de 1000.00 en este formato.",
        explanation:
          "−9 queda por debajo del mínimo. El entero más pequeño es −32 y, al dividirlo entre 4, obtienes −8.",
      },
    ],
  },
  {
    slug: "bytes",
    title: "Orden de bytes y banderas",
    summary:
      "Descifra los tres bytes FB FF 05 de un sensor para leer una temperatura y comprobar si hay un error.",
    sections: [
      {
        title: "Identifica los campos",
        body: [
          "Cada par de cifras hexadecimales representa un byte. Para interpretar varios bytes necesitas saber qué significa cada campo y en qué orden se guardan sus partes.",
          "En este ejemplo, el sensor usa dos bytes para la temperatura en C2 con formato 14.2 y un byte aparte para indicar su estado. Los bytes llegan en el orden FB FF 05.",
        ],
        table: {
          caption: "Datos recibidos del sensor",
          columns: ["Posición", "Hexadecimal", "Uso"],
          rows: [
            ["0", "FB", "Parte baja de la temperatura"],
            ["1", "FF", "Parte alta de la temperatura"],
            ["2", "05", "Banderas de estado"],
          ],
        },
      },
      {
        title: "Ordena los dos primeros bytes",
        body: [
          "La parte alta pesa 256 veces lo que pesa la baja. En big-endian llega primero la parte alta. En little-endian llega primero la baja. El sensor usa little-endian.",
        ],
        steps: [
          "Separa FB FF del byte de estado. Para escribir el número con la parte alta a la izquierda, coloca FF antes de FB. Conserva el orden de las cifras dentro de cada byte.",
          "Lee FFFB₁₆ sin signo. FF vale 255 y FB vale 251, así que 255 × 256 + 251 = 65531.",
          "El primer bit es 1. En C2 de 16 bits resta 2¹⁶ = 65536 y obtienes −5. Con dos bits fraccionarios divide entre 4. La temperatura es −1.25 °C.",
        ],
        table: {
          caption: "Dos formas de enviar FFFB₁₆",
          columns: ["Orden", "Primer byte", "Segundo byte"],
          rows: [
            ["Big-endian", "FF", "FB"],
            ["Little-endian", "FB", "FF"],
          ],
        },
      },
      {
        title: "Lee las banderas",
        body: [
          "Una bandera es un bit que indica si se cumple una condición. El sensor usa 1 para indicar que sí. El byte 05₁₆ se escribe 00000101₂. Numera sus bits desde 0 por la derecha.",
          "Los bits 0 y 2 están activos. La lectura está lista y el sensor está calibrado. El bit 1 vale 0, así que el sensor no reporta error.",
        ],
        table: {
          caption: "Estado indicado por 05₁₆",
          columns: ["Bit", "Condición", "Valor"],
          rows: [
            ["0", "Lectura lista", "1"],
            ["1", "Error", "0"],
            ["2", "Sensor calibrado", "1"],
          ],
        },
      },
    ],
    tool: {
      href: "/conversiones?from=hexadecimal&to=decimal&input=FFFB&signed=1",
      label: "Leer FFFB en C2",
    },
    guide: "/conversiones/hexadecimal-a-binario",
    questions: [
      {
        prompt: "Recibes 34 12 en little-endian. ¿Qué número hexadecimal forman?",
        answers: ["1234", "3412", "2143"],
        correct: 0,
        hint: "El primer byte contiene la parte de menor peso. Mueve bytes completos.",
        explanation:
          "La parte alta 12 se escribe a la izquierda y la baja 34 a la derecha. Las cifras dentro de cada byte conservan su orden.",
      },
      {
        prompt: "Si el byte de estado cambia de 05 a 07, ¿qué condición se activa?",
        answers: ["Lectura lista", "Sensor calibrado", "Error"],
        correct: 2,
        hint: "Compara 00000101 con 00000111 y cuenta posiciones desde el bit 0.",
        explanation:
          "Solo el bit 1 pasa de 0 a 1. En este sensor corresponde a la bandera de error.",
      },
      {
        prompt: "El mismo sensor envía F8 FF 05. ¿Qué temperatura indica en formato 14.2?",
        answers: ["−8 °C", "−2 °C", "62 °C"],
        correct: 1,
        hint: "Separa el estado, coloca el byte alto primero y aplica la escala después de interpretar el signo.",
        explanation:
          "FFF8₁₆ vale 65528 sin signo. Resta 65536 para obtener −8 en C2 y divide entre 4. La lectura es −2 °C.",
      },
    ],
  },
];
