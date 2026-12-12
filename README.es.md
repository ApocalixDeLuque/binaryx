# Binaryx

[Abrir Binaryx](https://binaryx-web.vercel.app/) · [Buscar una herramienta](https://binaryx-web.vercel.app/herramientas) · [Empezar con los bits](https://binaryx-web.vercel.app/aprender/bits)

[Read in English](README.md)

Binaryx explica cómo convertir números entre bases y cómo suma y multiplica una computadora en binario con signo. La interfaz está en español. Prueba con `11110011` en **Binario → Decimal**. El resultado inicial es `243`. Activa **Complemento a dos (C2)** y los mismos ocho bits representan `-13`.

## Rutas

| Ruta                     | Qué puedes hacer                                                                                                                                                   |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/`                      | Cambia los bits o escribe en decimal, hexadecimal u octal para explorar valores de 0 a 255. Abre el cálculo, una guía o un ejercicio.                              |
| `/herramientas`          | Busca calculadoras, guías y lecciones por nombre o tema, con o sin tildes.                                                                                         |
| `/bases-2-36`            | Convierte enteros y fracciones con signo, incluidos períodos como `0.(3)`. Pega hasta 100 líneas de 512 caracteres y elige hasta 64 cifras fraccionarias.          |
| `/texto-binario`         | Convierte texto UTF-8 o ASCII en bytes binarios, hexadecimales o decimales y viceversa. Busca los 128 códigos ASCII. Hasta 4096 bytes por conversión.              |
| `/operaciones-bit-a-bit` | Combina, invierte, desplaza y rota palabras de 4, 8, 16, 32 o 64 bits. Compara interpretaciones con y sin signo.                                                   |
| `/ieee-754`              | Examina números de 32 y 64 bits en punto flotante, sus campos, redondeo y valores especiales a partir de decimal, hexadecimal o binario.                           |
| `/bits-y-bytes`          | Compara unidades decimales y binarias de datos y estima el tiempo de descarga a partir de la velocidad de transferencia.                                           |
| `/aprender`              | Forma el 5 con cuatro bits. Busca cualquiera de los 256 valores de un byte en `/aprender#tabla`, consulta el glosario o resuelve el reto de `/aprender#reto`.      |
| `/aprender/<tema>`       | Empieza en `/aprender/bits` y recorre 10 lecciones desde el valor de cada posición hasta complemento a dos, multiplicación de Booth, punto fijo y orden de bytes.  |
| `/conversiones`          | Elige dos bases distintas, escribe un entero o una fracción, intercambia las bases y revisa los pasos.                                                             |
| `/conversiones/<pair>`   | Edita un ejemplo resuelto y consulta la tabla de equivalencias. Hay 12 rutas, entre ellas `/conversiones/decimal-a-binario` y `/conversiones/hexadecimal-a-octal`. |
| `/operaciones`           | Define el ancho en bits, elige la representación de cada operando y sigue una suma o multiplicación.                                                               |

## Cómo empezar

Abre **Aprender**. Prueba con `13` en el campo decimal de la página de inicio y apaga el bit que vale 4. La suma pasa de `8 + 4 + 1 = 13` a `8 + 1 = 9`. Las [lecciones](apps/web/src/lib/lessons.ts) incluyen 18 tablas de ejemplos y 30 preguntas con pistas. En el [reto final](apps/web/src/components/learning-exercises.tsx) escribes las respuestas a cinco problemas.

El navegador guarda tu avance en las lecciones. El reto final conserva el problema y la respuesta en esta pestaña para que puedas repasar una lección y volver. Si borras los datos del sitio, se pierde el avance. Si el navegador bloquea el almacenamiento, puedes practicar mientras sigas en la página. Sin JavaScript puedes leer las lecciones, desplegar las respuestas y consultar las primeras 16 filas de la tabla de conversiones.

## Ejecución local

Ejecuta los comandos desde la [raíz del espacio de trabajo de Bun](package.json) con **Bun 1.3.12**. Recomendamos **Node.js 24** para usar todas las herramientas del proyecto. Next.js 16.3.1 requiere Node.js 20.9.0 o posterior.

```bash
bun install --frozen-lockfile
bun run dev:web
```

Abre [localhost:3001](http://localhost:3001). La aplicación funciona sin claves de API ni un servidor de datos adicional.

### Pruebas y compilación para producción

```bash
bun run lint
bun run check-types
bun run test
bun run build
```

`bun run test` ejecuta [Vitest](apps/web/vitest.config.ts) mediante Turborepo. Usa el comando completo porque `bun test` selecciona el ejecutor de pruebas de Bun. Para iniciar la aplicación compilada en el puerto 3000, ejecuta `bun run --cwd apps/web start`.

Para las pruebas de navegador, primero compila con `bun run build` y luego ejecuta estos comandos desde la raíz. [Playwright](playwright.config.mjs) inicia su propio servidor en el puerto 3917 y prueba Chromium en escritorio, Firefox con el ancho de una tableta y WebKit con emulación móvil.

```bash
bunx playwright install chromium firefox webkit
bun run test:e2e
```

Para probar el sitio público, ejecuta `BINARYX_LIVE=1 bun run test:e2e`. El comando usa `https://binaryx-web.vercel.app` sin iniciar un servidor local. Las pruebas usan datos de ejemplo e interceptan las acciones de copiar y compartir.

### Direcciones del sitio

Para usar tu dominio, configura `NEXT_PUBLIC_SITE_URL=https://binaryx.example.org` en `apps/web/.env.local` antes de compilar y sustituye el dominio de ejemplo por el tuyo. [La función que valida la URL](apps/web/src/lib/seo.ts) usa solo el origen HTTPS para los enlaces canónicos, los metadatos de redes sociales y el mapa del sitio. Rechaza, entre otros, localhost, las direcciones IP y los dominios de prueba `*.vercel.app`. Si falta el valor o se rechaza, se usa `https://binaryx-web.vercel.app`. Los enlaces que copias para compartir un cálculo usan el origen actual del navegador.

## Conversión de bases

El valor absoluto máximo es **`2^16384 − 1`**. La parte entera admite hasta 16,384 dígitos binarios, 5,462 octales, 4,933 decimales o 4,096 hexadecimales. Al alcanzar el máximo de dígitos en octal o decimal, el valor aún debe caber en 16,384 bits. La [guía de conversiones](apps/web/CONVERSIONS_GUIDE.md) explica el espacio adicional para fracciones. Usa `-` al inicio para indicar un valor negativo y un punto para separar la fracción. En decimal puedes separar los millares con comas, como en `1,234.5`. En las otras bases puedes usar espacios entre dígitos, como en `1111 0011`. En conversiones largas se pueden resumir los pasos sin cambiar el resultado calculado.

- **Desde decimal**, divide la parte entera entre la base de destino y lee los residuos en orden inverso. Multiplica la fracción por esa misma base. Por ejemplo, `10.625` equivale a `1010.101` en binario. Si la fracción supera las 20 posiciones, aumenta la última cifra de la magnitud cuando la siguiente sea al menos `1` en binario, `4` en octal u `8` en hexadecimal.
- **A decimal**, multiplica cada cifra por su valor posicional y suma los productos. Si la entrada tiene parte fraccionaria, el resultado muestra exactamente 20 decimales. La magnitud se redondea hacia arriba cuando la cifra siguiente es `5` o mayor.
- **Entre binario, octal y hexadecimal**, reagrupa los bits directamente. Cada cifra octal ocupa tres bits y cada cifra hexadecimal ocupa cuatro. Así se conserva el valor incluso en fracciones largas.

### Complemento a dos

Los enteros decimales mayores o iguales a cero usan al menos ocho bits en binario. Así, `42` se convierte en `00101010`. Para `-13`, el resultado inicial es `-1101`. En C2 con ocho bits obtienes `11110011`. El conversor aumenta el ancho si hace falta. Para representar enteros decimales negativos en hexadecimal con C2, empieza con 16 bits y duplica el ancho hasta que el valor quepa. Los enteros menores que `−2^16383` se muestran con signo menos porque el C2 necesitaría un bit adicional.

| Decimal   | Hexadecimal en C2 |
| --------- | ----------------- |
| `-20`     | `FFEC`            |
| `-276`    | `FEEC`            |
| `-2076`   | `F7E4`            |
| `-9999`   | `D8F1`            |
| `-999999` | `FFF0BDC1`        |

El orden de los bytes cambia cómo se presenta la palabra. Para `-20`, el orden big-endian es `FF EC` y el orden little-endian es `EC FF`.

Al convertir enteros binarios o hexadecimales a decimal, puedes activar C2 si el bit más significativo es 1 y no escribiste un signo menos. Los dígitos de entrada determinan el ancho. En hexadecimal, `FF` puede representar `255` o `-1`, `0FF` vale `255` y `-FF` vale `-255`. El conversor excluye de C2 las conversiones con octal y las entradas con parte fraccionaria.

En **Comprobación** puedes ver la conversión inversa y saber si el redondeo afecta el resultado. **Copiar** copia el resultado sin agrupar. Cuando hay grupos de dígitos, el menú también permite copiarlos con separadores. **Copiar enlace** incluye la entrada y las opciones de visualización en la URL. Si la entrada es muy larga, conserva el enlace completo, incluida la parte después de `#`. El navegador lee esos dígitos de forma local para que la solicitud al servidor sea breve.

## Aritmética binaria

Elige un formato con signo `I.F` de **1 a 32 bits en total**. Los `I` bits enteros incluyen el signo. Los `F` bits fraccionales definen un paso de `2^-F`. El formato `8.0` admite enteros de `-128` a `127`. El formato `8.8` usa 16 bits con un paso de `1/256`.

Elige primero el formato. Si lo cambias, se borran ambos operandos. Escribe valores decimales sin separadores de millares o exactamente `I + F` bits sin espacios ni punto. En `8.0`, `10000001` representa `-1` en signo y magnitud, `-126` en complemento a uno (A1) y `-127` en complemento a dos (A2). La calculadora usa A2 internamente.

- La **suma** conserva los `I + F` bits menos significativos. Para restar, suma un operando negativo. En `8.0`, `13 + (-5)` da `00001000` (`8`) con acarreo (`C`) y sin desbordamiento con signo (`V`). La suma `127 + 1` da `-128` con `V` activo y `C` inactivo. Las banderas `Z` y `N` indican si el resultado almacenado es cero o negativo.
- La **multiplicación de enteros** usa el algoritmo de Booth y conserva el doble de bits que cada operando. En `8.0`, `-3 × 5` da `1111111111110001` (`-15`).
- En la **multiplicación en punto fijo**, cada entrada decimal se redondea al valor representable más cercano, con empates hacia el infinito positivo. Para el producto, puedes redondear al más cercano con empates hacia el infinito positivo o lejos de cero, truncar hacia cero o redondear hacia el infinito negativo. Si el producto redondeado sale del rango, se limita al extremo más cercano.

Prueba `-0.5 × 0.5` en `3.1`. El producto exacto, `-0.25`, queda justo a la mitad entre dos valores representables. **Al más cercano** da `0` y **Empates lejos de cero** da `-0.5`.

**Copiar** copia el resultado decimal. En **Exportar** puedes copiar un resumen de texto, los valores binarios, JSON, una tabla CSV o un enlace con los operandos y la configuración. **Compartir** abre el menú del sistema si está disponible. En caso contrario, copia el enlace. **Imprimir o guardar PDF** abre el diálogo de impresión del navegador. La opción de guardar en PDF depende del navegador y del sistema.

## Código y pruebas

La [aplicación web](apps/web/package.json) usa App Router de Next.js, React 19, TypeScript en modo estricto, Tailwind CSS y Radix UI.

- La [guía de conversiones](apps/web/CONVERSIONS_GUIDE.md) explica la validación, los cálculos con BigInt y BigNumber, los campos de resultado, los ejemplos resueltos y las pruebas.
- El [módulo de aritmética binaria](apps/web/src/lib/binary-math.ts) implementa los formatos con signo y los algoritmos. El [módulo de operaciones](apps/web/src/lib/operations.ts) interpreta las entradas y elige el método. Las [funciones de exportación](apps/web/src/lib/operations-export.ts) preparan los datos del cálculo para compartirlos.
- Coloca las importaciones al inicio del módulo. En los `switch` sobre uniones discriminadas o enumeraciones, verifica con `never` en la rama `default` que se hayan cubierto todos los casos.

## Comunidad, código fuente y licencia

Consulta la [guía de contribución](CONTRIBUYENDO.md) y el [código de conducta](CODIGO_DE_CONDUCTA.md). Usamos Conventional Commits. Al [reportar un error](https://github.com/ApocalixDeLuque/binaryx/issues), incluye la ruta, las entradas exactas, el formato, el resultado esperado, el resultado obtenido y los pasos para reproducirlo. Para proponer una mejora, explica qué cálculo quieres hacer. Reporta vulnerabilidades en privado según la [política de seguridad](SEGURIDAD.md).

Binaryx se distribuye bajo la [licencia GNU AGPL-3.0](LICENSE). El enlace **Código fuente** del pie de página lleva al [repositorio](https://github.com/ApocalixDeLuque/binaryx) o a la revisión que indica `VERCEL_GIT_COMMIT_SHA` cuando está disponible. Si publicas una versión modificada, mantén visible un enlace al código fuente de esa versión para quienes la usen por la red, conforme a la sección 13.
