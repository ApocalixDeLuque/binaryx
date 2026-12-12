# Binaryx

Open [Binaryx](https://binaryx-web.vercel.app/) · [Find a tool](https://binaryx-web.vercel.app/herramientas) · [Start with bits](https://binaryx-web.vercel.app/aprender/bits)

[Leer en español](README.es.md)

Binaryx explains how to convert numbers between bases and how a computer adds and multiplies signed binary numbers. The interface is in Spanish. Try `11110011` in **Binario → Decimal**. The ordinary value is `243`. Turn on **Complemento a dos (C2)** and the same eight bits represent `-13`.

## Routes

| Path                     | What you can do                                                                                                                                                        |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                      | Flip bits or edit decimal, hexadecimal or octal to explore values from 0 to 255. Open the calculation, a guide or an exercise.                                         |
| `/herramientas`          | Find calculators, guides and lessons by name or topic. Search ignores accent marks.                                                                                    |
| `/bases-2-36`            | Convert signed integers and fractions, including recurring digits such as `0.(3)`. Paste up to 100 lines of 512 characters and set up to 64 fractional places.         |
| `/texto-binario`         | Convert UTF-8 or ASCII text to and from binary, hex or decimal bytes. Search all 128 ASCII codes. Up to 4,096 bytes per conversion.                                    |
| `/operaciones-bit-a-bit` | Combine, invert, shift and rotate words of 4, 8, 16, 32 or 64 bits. Compare signed and unsigned interpretations.                                                       |
| `/ieee-754`              | Inspect binary32 and binary64 values, bit fields, rounding and special values from a decimal, hexadecimal or binary input.                                             |
| `/bits-y-bytes`          | Compare decimal and binary data units and estimate download time from a transfer rate.                                                                                 |
| `/aprender`              | Make 5 with four bits. Search all 256 byte values at `/aprender#tabla`, explore the glossary or try the final challenge at `/aprender#reto`.                           |
| `/aprender/<topic>`      | Start at `/aprender/bits` and work through 10 lessons from positional values to two’s complement, Booth multiplication, fixed point and byte order.                    |
| `/conversiones`          | Choose two different bases, enter an integer or fraction, swap the bases and inspect the steps.                                                                        |
| `/conversiones/<pair>`   | Edit a worked example and consult the equivalence table. There are 12 directions, including `/conversiones/decimal-a-binario` and `/conversiones/hexadecimal-a-octal`. |
| `/operaciones`           | Set the word size, choose each operand's encoding and follow an addition or multiplication.                                                                            |

## Learning path

Start with **Aprender**. Try `13` in the decimal field on the home page, then switch off the bit worth 4. The sum goes from `8 + 4 + 1 = 13` to `8 + 1 = 9`. The [Spanish lessons](apps/web/src/lib/lessons.ts) include 18 worked tables and 30 practice questions with hints. The [final challenge](apps/web/src/components/learning-exercises.tsx) asks for five typed answers.

The browser keeps lesson progress locally. The final challenge keeps the current problem and answer in this tab so you can review a lesson and return. Clearing site data removes saved progress. With storage blocked you can still practise on the current page. With JavaScript disabled you can read the lessons, expand answers and view the first 16 rows of the byte table.

## Run locally

Run the commands from the [Bun workspace root](package.json) with **Bun 1.3.12**. We recommend **Node.js 24** for the full toolchain. Next.js 16.3.1 requires Node.js 20.9.0 or newer.

```bash
bun install --frozen-lockfile
bun run dev:web
```

Open [localhost:3001](http://localhost:3001). No API key or separate backend is required.

### Checks and production build

```bash
bun run lint
bun run check-types
bun run test
bun run build
```

`bun run test` runs [Vitest](apps/web/vitest.config.ts) through Turborepo. Use the full command because `bun test` selects Bun's own test runner. To serve the build locally on port 3000, run `bun run --cwd apps/web start`.

For browser tests, build first with `bun run build`, then run the following from the root. [Playwright](playwright.config.mjs) starts its own server on port 3917 and runs desktop Chromium, Firefox at tablet width and mobile WebKit.

```bash
bunx playwright install chromium firefox webkit
bun run test:e2e
```

To test the public site, run `BINARYX_LIVE=1 bun run test:e2e`. This uses `https://binaryx-web.vercel.app` and skips the local server. The tests use sample inputs and intercept clipboard and sharing calls.

### Site URLs

For a custom domain, set `NEXT_PUBLIC_SITE_URL=https://binaryx.example.org` in `apps/web/.env.local` before building, replacing the example domain with yours. [The URL resolver](apps/web/src/lib/seo.ts) uses only the HTTPS origin for canonical links, social metadata and the sitemap. Missing or rejected values, including localhost, IP addresses and `*.vercel.app` previews, fall back to `https://binaryx-web.vercel.app`. Copied calculation links use the browser's current origin.

## Base conversions

The largest magnitude is **`2^16384 − 1`**. The integer part can have up to 16,384 binary, 5,462 octal, 4,933 decimal or 4,096 hexadecimal digits. At the maximum octal or decimal length the value must still fit in 16,384 bits. The [conversion guide](apps/web/CONVERSIONS_GUIDE.md) explains the extra room for fractions. Use a leading `-` for negatives and a point for fractions. Decimal accepts thousands separators such as `1,234.5`. The other bases allow spaces between digits, as in `1111 0011`. Large conversions may show fewer steps while retaining the calculated result.

- **From decimal**, divide the integer repeatedly and read the remainders in reverse. Multiply the fraction by the target base. For example, `10.625` becomes `1010.101` in binary. If the fraction continues past 20 places, the next digit rounds the magnitude up at `1` in binary, `4` in octal or `8` in hexadecimal.
- **To decimal**, sum each digit times its positional weight. An input with a fractional part produces exactly 20 decimal places, rounding up in magnitude when the next digit is at least `5`.
- **Between binary, octal and hexadecimal**, regroup bits directly. One octal digit uses three bits and one hexadecimal digit uses four. This preserves the value even for long fractions.

### Two's complement

Nonnegative decimal integers use at least eight binary digits, so `42` becomes `00101010`. For `-13`, the ordinary result is `-1101`. C2 gives `11110011` at eight bits. The converter widens the word when necessary. For negative decimal integers in hexadecimal, C2 starts at 16 bits and doubles the width until the value fits. A negative integer below `−2^16383` uses a minus sign because C2 would need an extra bit.

| Decimal   | Hexadecimal C2 |
| --------- | -------------- |
| `-20`     | `FFEC`         |
| `-276`    | `FEEC`         |
| `-2076`   | `F7E4`         |
| `-9999`   | `D8F1`         |
| `-999999` | `FFF0BDC1`     |

Byte order changes how the word is laid out. For `-20`, big-endian order is `FF EC` and little-endian order is `EC FF`.

When converting binary or hexadecimal integers to decimal, C2 is available only if the highest bit is set and there is no explicit minus. The input digits determine the width. Hexadecimal `FF` can mean `255` or `-1`, whereas `0FF` means `255` and `-FF` means `-255`. The converter excludes octal and inputs with a fractional part from C2.

**Comprobación** converts the answer back to the original base and indicates when rounding affects the check. **Copiar** copies the ungrouped answer. The copy menu also offers grouped digits when the two forms differ. **Copiar enlace** includes the input and display settings in the URL. For very long inputs, keep the entire link, including the part after `#`. The browser reads those digits locally so the request stays small.

## Binary arithmetic

Choose a signed format `I.F` with **1–32 bits total**. The integer count `I` includes the sign bit. The `F` fractional bits give a step of `2^-F`. Format `8.0` accepts integers from `-128` to `127`. Format `8.8` uses 16 bits with a step of `1/256`.

Choose the format first. Changing it clears both operands. Enter decimal values without thousands separators or exactly `I + F` bits without spaces or a point. In `8.0`, `10000001` means `-1` in sign and magnitude, `-126` in one's complement (A1) and `-127` in two's complement (A2). The calculator uses A2 internally.

- **Addition** keeps the low `I + F` bits. To subtract, add a negative operand. In `8.0`, `13 + (-5)` gives `00001000` (`8`) with carry (`C`) and no signed overflow (`V`). The sum `127 + 1` wraps to `-128` with `V` set and `C` clear. `Z` and `N` indicate whether the stored result is zero or negative.
- **Integer multiplication** uses Booth's algorithm and keeps twice the operand width. In `8.0`, `-3 × 5` gives `1111111111110001` (`-15`).
- **Fixed-point multiplication** first rounds each decimal input to the nearest representable value, with ties toward positive infinity. For the product, choose nearest with ties toward positive infinity, nearest with ties away from zero, truncation toward zero or rounding down toward negative infinity. A rounded product outside the format's range saturates at the nearest endpoint.

Try `-0.5 × 0.5` in `3.1`. The exact product `-0.25` lies halfway between two representable values. **Al más cercano** gives `0` and **Empates lejos de cero** gives `-0.5`.

**Copiar** copies the decimal result. **Exportar** can copy a text summary, binary words, JSON, CSV or a link containing the operands and settings. **Compartir** uses the system share sheet when available and otherwise copies the link. **Imprimir o guardar PDF** opens the browser's print dialog, where PDF support depends on the browser and system.

## Code and tests

The [web workspace](apps/web/package.json) uses the Next.js App Router, React 19, strict TypeScript, Tailwind CSS and Radix UI.

- The [conversion guide](apps/web/CONVERSIONS_GUIDE.md) covers validation, the BigInt and BigNumber calculations, result fields, worked examples and tests.
- [Binary math](apps/web/src/lib/binary-math.ts) implements the signed formats and algorithms. [Operations](apps/web/src/lib/operations.ts) parses inputs and selects the method. [Export helpers](apps/web/src/lib/operations-export.ts) serialize the calculation.
- Keep imports at the top of each module. For a `switch` over a discriminated union or enum, include an exhaustive `never` check in the `default` branch.

## Community, source and license

See the [contribution guide](CONTRIBUTING.md) and [code of conduct](CODE_OF_CONDUCT.md). Use Conventional Commits. To [report a bug](https://github.com/ApocalixDeLuque/binaryx/issues), include the route, exact inputs, format, expected and actual results, and steps to reproduce. For a feature request, describe the calculation you want to do. Report vulnerabilities privately through the [security policy](SECURITY.md).

Binaryx is licensed under [GNU AGPL-3.0](LICENSE). The footer's **Código fuente** link points to the [source repository](https://github.com/ApocalixDeLuque/binaryx), or to the revision identified by `VERCEL_GIT_COMMIT_SHA` when available. If you serve a modified version, keep a visible link to its corresponding source for remote users as described in section 13.
