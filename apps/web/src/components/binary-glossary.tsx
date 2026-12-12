import { ChevronDown } from "lucide-react";

const terms = [
  [
    "Acarreo (carry)",
    <>
      Es el 1 que llevas a la columna de la izquierda al sumar en binario. En{" "}
      <code>1 + 1 = 10</code>, escribes 0 y llevas 1. Si ese 1 sale de la última columna, se activa
      la bandera C.
    </>,
  ],
  [
    "Ancho y signo",
    <>
      El ancho es la cantidad de bits que usas. Con 8 bits sin signo caben los enteros de 0 a 255.
      Con los mismos 8 bits en complemento a dos caben los de −128 a 127.
    </>,
  ],
  [
    "Banderas (C, V, Z, N)",
    <>
      Son bits que indican qué pasó en una operación. C indica acarreo final, V desbordamiento con
      signo, Z resultado cero y N resultado negativo. En 4 bits, <code>1111 + 0001</code> deja{" "}
      <code>0000</code> con C y Z en 1.
    </>,
  ],
  [
    "Base y dígito",
    <>
      La base indica cuántos símbolos puedes usar en cada posición. Binario usa 0 y 1, octal del 0
      al 7 y decimal del 0 al 9. Hexadecimal añade las letras A a F para los valores del 10 al 15.
    </>,
  ],
  [
    "Bit y byte",
    <>
      Un bit es una cifra binaria, 0 o 1. Un byte reúne 8 bits. Por ejemplo, <code>00001101</code>{" "}
      ocupa un byte y vale 13 en decimal.
    </>,
  ],
  [
    "Booth",
    <>
      Es un método para multiplicar enteros con signo. En cada paso miras dos bits. Con{" "}
      <code>01</code> sumas el multiplicando, con <code>10</code> lo restas y con <code>00</code> o{" "}
      <code>11</code> dejas la suma como está. Luego desplazas los bits a la derecha y conservas el
      signo.
    </>,
  ],
  [
    "Ceros a la izquierda",
    <>
      Sirven para completar el ancho de un número sin signo. En binario, <code>101</code> y{" "}
      <code>00000101</code> valen 5. El segundo ocupa 8 bits.
    </>,
  ],
  [
    "Cociente y residuo",
    <>
      Al dividir 13 entre 2, el 2 cabe 6 veces y sobra 1. El cociente es 6 y el residuo es 1. Ese
      residuo es el último dígito de 13 en binario.
    </>,
  ],
  [
    "Complemento a uno (A1)",
    <>
      Para cambiar el signo, cambia cada 0 por 1 y cada 1 por 0. En 4 bits, <code>0011</code>{" "}
      representa 3 y <code>1100</code> representa −3 en A1.
    </>,
  ],
  [
    "Complemento a dos (A2, C2)",
    <>
      Para escribir −3 en 4 bits, empieza con <code>0011</code> (3). Invierte los bits para obtener{" "}
      <code>1100</code> y suma 1. El resultado es <code>1101</code>. Sin signo, esos mismos bits
      valen 13.
    </>,
  ],
  [
    "Desbordamiento (overflow)",
    <>
      Ocurre cuando el resultado con signo queda fuera del rango. En 4 bits con signo, el máximo es
      7. Al sumar <code>0111 + 0001</code> queda <code>1000</code>, que en A2 vale −8. Hay
      desbordamiento (V = 1) aunque el acarreo final sea 0.
    </>,
  ],
  [
    "Fracción binaria",
    <>
      A la derecha del punto, cada posición vale la mitad de la anterior. En <code>0.11</code> en
      binario sumas un medio y un cuarto. El resultado es 0.75 en decimal.
    </>,
  ],
  [
    "Orden de bytes (endian)",
    <>
      Indica qué byte guardas primero. Para el número hexadecimal <code>1234</code>, en{" "}
      <i lang="en">big-endian</i> guardas <code>12 34</code> y en <i lang="en">little-endian</i>{" "}
      guardas <code>34 12</code>. Las cifras dentro de cada byte conservan su orden.
    </>,
  ],
  [
    "Punto fijo (I.F)",
    <>
      El punto siempre ocupa el mismo lugar. I cuenta los bits enteros, incluido el signo, y F los
      bits de la fracción. En el formato <code>4.2</code>, los bits <code>0011.01</code> representan
      3 más un cuarto, o sea 3.25.
    </>,
  ],
  [
    "Redondeo",
    <>
      Eliges un valor que el formato pueda guardar. Si solo caben enteros, al redondear −2.7 al más
      cercano obtienes −3. Al redondear hacia cero obtienes −2.
    </>,
  ],
  [
    "Saturación",
    <>
      Si el resultado sale del rango, usas el límite más cercano. Por ejemplo, en formato{" "}
      <code>4.1</code> el máximo es 7.5. Al multiplicar 3 por 3, la saturación deja 7.5.
    </>,
  ],
  [
    "Signo y magnitud",
    <>
      El primer bit indica el signo y los demás indican cuánto vale el número sin ese signo. En 4
      bits, <code>0011</code> representa 3 y <code>1011</code> representa −3.
    </>,
  ],
  [
    "Valor de posición",
    <>
      Una cifra vale más cuanto más a la izquierda está. En <code>101</code> en binario, el primer 1
      vale 4 y el último vale 1. Juntos suman 5.
    </>,
  ],
] as const;

export function BinaryGlossary() {
  const middle = Math.ceil(terms.length / 2);
  return (
    <section id="glosario" aria-labelledby="glosario-titulo" className="min-w-0">
      <h2 id="glosario-titulo" className="bx-section-title">
        Glosario
      </h2>
      <div className="mt-4 grid gap-x-8 text-sm wrap-anywhere md:grid-cols-2">
        {[terms.slice(0, middle), terms.slice(middle)].map((column) => (
          <div key={column[0][0]}>
            {column.map(([name, definition]) => (
              <details key={name} className="group border-b">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 py-2 font-medium hover:text-signal [&::-webkit-details-marker]:hidden">
                  {name}
                  <ChevronDown
                    aria-hidden
                    className="size-4 shrink-0 text-muted-foreground group-open:rotate-180"
                  />
                </summary>
                <p className="max-w-prose pb-4 leading-relaxed text-muted-foreground [&_code]:font-mono [&_code]:text-foreground">
                  {definition}
                </p>
              </details>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
