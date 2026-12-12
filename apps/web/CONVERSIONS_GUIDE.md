# Working with base conversions

[English README](../../README.md) · [README en español](../../README.es.md)

Use [`@/lib/base-conversions`](src/lib/base-conversions.ts) for the 12 directed conversions between `"binary"`, `"octal"`, `"decimal"` and `"hexadecimal"`. It exports `convertBetweenBases`, all 12 direct converters and the [`BaseType`, `ConversionResult` and `ConversionStep` types](src/lib/utils/conversion-types.ts). The `@` alias resolves to `apps/web/src`.

## Read both answers

```ts
import { convertBetweenBases } from "@/lib/base-conversions";

const result = convertBetweenBases("-276", "decimal", "hexadecimal", undefined, false);
const ordinary = result.unsignedResult ?? result.output;
const c2 = result.canUseTwosComplement
  ? (result.twosComplementHex ?? result.signedResult)
  : undefined;

console.log(ordinary, c2); // -114 FEEC
console.log(result.endianness?.littleEndian); // ["EC", "FE"]
```

Argument four is reserved. Pass `false` as argument five for ungrouped `output`. Grouping defaults to on and affects only `output`. Octal and hexadecimal expansions into binary stay ungrouped in the dispatcher. The [display helper](src/components/formatted-number.tsx) handles visual separators.

For compatibility, `output` can differ from the ordinary answer. These are the raw strings with grouping disabled.

| Input and direction                           | `unsignedResult` | C2 view     | `output`   |
| --------------------------------------------- | ---------------- | ----------- | ---------- |
| `-13` decimal → binary                        | `-1101`          | `11110011`  | `11110011` |
| `-276` decimal → hexadecimal                  | `-114`           | `FEEC`      | `-114`     |
| `11110011` binary → decimal                   | `243`            | `-13`       | `243`      |
| `11110011` binary → decimal, width 8 supplied | `243`            | `-13`       | `-13`      |
| `FF` hexadecimal → decimal                    | `255`            | `-1`        | `255`      |
| `0FF` hexadecimal → decimal                   | `255`            | Unavailable | `255`      |
| `-FF` hexadecimal → decimal                   | `-255`           | Unavailable | `-255`     |

Always check `canUseTwosComplement` before offering C2. Some converters populate `signedResult` with the ordinary value even when C2 is unavailable. For binary → decimal, `magnitude` retains the original binary digits. Use `unsignedResult` for the ordinary decimal value. The [workspace's `answer` helper](src/components/conversion-state.ts) applies these rules when displaying, copying or swapping the result.

## Validate the original text

Pass the input string through [validation](src/lib/utils/calculation-helpers.ts) before stripping separators or converting it to a JavaScript number. This preserves leading zeros, fractional digits and large integers. The dispatcher throws for invalid inputs and identical bases. The workspace clears the answer on empty or invalid input.

- Use an optional leading `-` and digits on both sides of any point. Decimal allows correctly grouped thousands, such as `1,234.56`. The other bases accept whitespace between digits and hexadecimal accepts either letter case. These conversion fields reject `+3`, `.5`, `5.` and decimal `1e3`.
- The largest magnitude is `2^16384 − 1`. The parser checks the value as well as the length. The integer limits in binary, octal, decimal and hexadecimal are 16,384, 5,462, 4,933 and 4,096 digits respectively. The total ceilings with a fractional part are 16,464, 5,489, 4,953 and 4,116 digits respectively. A sign, point and separators do not count toward those totals. Raw text is limited to twice the total ceiling plus two characters.
- For binary, octal and hexadecimal fractions, the available width is the greater of 80 bits and the unused part of a 16,384-bit word. Zero occupies one integer bit. Regrouping can pad octal and hexadecimal fractions with low zero bits. The extra space accommodates the 20 places emitted for a decimal fraction in hexadecimal. `MAX_CONVERSION_BITS` is 16,384. `MAX_CONVERSION_DIGITS` remains 4,096, the hexadecimal integer limit.
- Negative numbers below `−2^16383` retain the explicit minus because the C2 encoding would require a wider word.
- Optional widths are integers from 1 to 16,384. Argument six, `decimalToBinaryBits`, requests a width for decimal integers. Nonnegative values are padded to at least eight bits. Negative values keep the explicit minus and unpadded magnitude in the ordinary view. The C2 word uses at least eight bits and expands to fit, so `-129` at a requested width of 8 becomes `101111111`.
- Argument seven, `binaryToDecimalBits`, selects the signed `output` when available. Input digits always determine the actual width. Check `bitLengthWarning` when a requested width was adjusted.

## Follow the calculation

| Direction            | Implementation                                         | How the result is formed                                                                                                                                |
| -------------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Decimal → 2, 8 or 16 | [from-decimal.ts](src/lib/conversions/from-decimal.ts) | Divide the integer with BigInt and read remainders in reverse. Multiply the fraction with BigNumber and read the digits in order.                       |
| 2, 8 or 16 → decimal | [to-decimal.ts](src/lib/conversions/to-decimal.ts)     | Explain each positional contribution. Compute the fractional output with integer division and a remainder to round once.                                |
| Between 2, 8 and 16  | [regroup.ts](src/lib/conversions/regroup.ts)           | Expand into bits and regroup from the point outward. Pad incomplete groups on the left for integers and on the right for fractions. The value is exact. |

### Rounding

From decimal, stop when the fraction terminates or keep 20 places and inspect the next digit. To decimal, always print 20 places for a fractional input. Round the magnitude up when the next digit reaches half the destination base. Ties go away from zero. A result that rounds to zero loses its minus sign. The converters share [precision and step helpers](src/lib/conversions/shared.ts).

- Decimal `0.1` becomes binary `0.00011001100110011010`. The first discarded bit is `1`.
- Decimal `0.9999999` becomes binary `1.00000000000000000000`. A carry can change the integer.
- Binary `1010.101` becomes decimal `10.62500000000000000000`.
- Octal `7.4` becomes hexadecimal `7.8` by regrouping, with no 20-place limit.

### Signed words

For a negative decimal integer, invert the padded magnitude and add one. Hexadecimal uses the smallest fitting width from 16, 32, 64, … bits. `endianness.bigEndian` and `endianness.littleEndian` retain every byte, including `00`. To decode a binary or hexadecimal integer with the top bit set and no explicit minus, subtract `2^width` from the unsigned value. For example, `FFEC` means `65516 - 65536 = -20` in C2. Octal and fractional inputs, including `-20.0`, have no C2 view.

## Render the steps

- `steps` describes the magnitude in every direction. Each row has a numeric `step`, the strings `input`, `operation`, `output` and an optional `remainder`. Use `signedSteps` for the additional C2 work.
- For decimal input, `integerSteps[i].quotient` holds the **dividend** of that row. The first row for `45` divided by 2 contains `45` and remainder `1`. The corresponding `steps` row shows the resulting quotient `22`. In `fractionalSteps`, `bit: -1` marks the initial fraction. Prefer `exactValue` for display when present.
- `rounding` records `precision`, `nextDigit` and `roundedUp`. `stepsTruncated` indicates that the converter summarized a large calculation. The detail threshold is 256 and the count depends on the algorithm. Read the final answer from the result fields even when the step list is abbreviated.

## Routes and UI

[Guide data](src/lib/conversion-guides.ts) supplies the example, method, steps and reference values for each direction. The [guide page](src/app/%28routes%29/conversiones/%5Bpair%5D/page.tsx) generates a static route for each Spanish slug. For example, `/conversiones/decimal-a-binario` starts with `45` → `00101101`. The [worked example and equivalence table](src/components/conversion-guide.tsx) remain readable without JavaScript.

The [conversion panel](src/components/conversion-panel.tsx) coordinates the [input and answer](src/components/input-results-panel.tsx), [results panel](src/components/conversion-results-panel.tsx) and [copy controls](src/components/conversion-copy.tsx). The results panel combines [step tables](src/components/results/steps.tsx), [bit weights, byte order and flags](src/components/results/representation.tsx) and a [reverse conversion check](src/components/results/verification.tsx). A maximum-width result fits the reverse conversion. A rounded fraction can lose precision.

Shared links use the base identifiers from the TypeScript API. For example, `/conversiones?from=decimal&to=hexadecimal&input=-276&signed=1` selects C2. Use `group=0` to hide separators and `bits` to request a decimal-to-binary width.

## Signed arithmetic uses a separate API

The [calculator](src/lib/operations.ts) imports from [`@/lib/binary-math`](src/lib/binary-math.ts). Its `decimalToBinary` and `binaryToDecimal` operate on a signed [`FormatConfig`](src/lib/types.ts) and return a `NumberValue`. Catch parsing errors and check `validation.isValid` before calculating. Read the stored value as `rawInt / getFormatRange(format).scale`. The `decimal` field retains the input before rounding.

- `parseDecimalInput` accepts a sign, a decimal point and an exponent. It rejects thousands separators and limits trimmed text to 512 characters. Integer formats reject nonintegral values. For `I` integer bits including the sign and `F` fractional bits, the A2 range is `-2^(I-1)` through `2^(I-1) - 2^-F`, with `1 ≤ I + F ≤ 32` and `I ≥ 1`.
- `binaryToDecimal` accepts exactly `totalBits` digits. Encoding `"signed"` means sign and magnitude, `"a1"` means one's complement and `"a2"` means two's complement. The returned `bin` is A2. Both forms of negative zero normalize to zero.
- `performArithmetic` adds two values in the same format. `carryMap` records the carry **out** of each column, most significant first. `flags.C` is unsigned carry and `flags.V` is signed overflow.
- `boothMultiply` returns the exact double-width `bin`. Its `result` is a decimal string when the product exceeds JavaScript's safe integer range.
- `fixedPointMultiply` uses the selected format and product rounding mode. Decimal operands round to nearest with ties toward positive infinity. Product modes are `nearest` (ties toward positive infinity), `half-away` (ties away from zero), `trunc` (toward zero) and `floor` (toward negative infinity). `productExact` and `roundedExact` hold raw integer strings before saturation. Read `saturated`, `bin` and `resultDecimal` for the stored result.

## Test a change

From the repository root, run `bun run test` for Vitest. The [direct converter tests](src/lib/base-conversions.test.ts), [exact conversion checks](src/lib/base-conversions.exact.test.ts), [guide tests](src/lib/conversion-guides.test.ts), [signed arithmetic tests](src/lib/binary-math.test.ts) and [operations tests](src/lib/operations.test.ts) cover different contracts. When changing a guide, check both its worked example and its equivalence rows against the converter.

For browser coverage, run `bun run build`, `bunx playwright install chromium firefox webkit` and `bun run test:e2e` from the root. The [converter tests](../../e2e/converter.spec.js) exercise editing, swapping, clearing, keyboard controls and copying. The [operations tests](../../e2e/operations.spec.js) check results and exports.
