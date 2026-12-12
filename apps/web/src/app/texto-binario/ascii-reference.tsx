"use client";

import { useEffect, useState } from "react";
import { observeOverflow } from "@/components/results/scroll-region";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { searchAscii } from "@/lib/text-bytes-ascii";

export function AsciiReference() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const [query, setQuery] = useState("");
  const rows = searchAscii(query);

  return (
    <section id="ascii" aria-labelledby="ascii-titulo" className="@container min-w-0 scroll-mt-5">
      <h2 id="ascii-titulo" className="bx-section-title">
        Tabla ASCII
      </h2>
      <p className="mt-3 text-muted-foreground">
        ASCII usa 7 bits. Al escribir cada código como un byte, el primer bit es 0. UTF-8 usa esos
        mismos bytes para los códigos de 0 a 127. Los códigos de 0 a 31 y el 127 son de control.
      </p>
      <div className="mt-4 [@media(scripting:none)]:hidden">
        <Label htmlFor="buscar-ascii" className="mb-2 leading-snug">
          Buscar carácter, código o nombre
        </Label>
        <Input
          id="buscar-ascii"
          type="search"
          readOnly={!ready}
          value={query}
          onChange={(event) => setQuery(event.currentTarget.value)}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          aria-describedby="ayuda-ascii"
          aria-controls="codigos-ascii"
        />
        <p id="ayuda-ascii" className="mt-2 text-muted-foreground">
          Prueba con A, 65, 0x41, 01000001 o salto de línea.
        </p>
      </div>
      <p role="status" className="my-2 font-medium">
        {rows.length === 0
          ? "Sin coincidencias. Prueba con otro código o nombre."
          : rows.length === 1
            ? "1 código"
            : `${rows.length} códigos`}
      </p>
      <Table
        id="codigos-ascii"
        aria-label="Códigos ASCII"
        className="[&_:is(th,td)]:px-1 [&_:is(th,td)]:py-1.5 @[22rem]:[&_:is(th,td)]:px-3"
        containerProps={{
          ref: observeOverflow,
          tabIndex: 0,
          role: "region",
          "aria-label": "Equivalencias ASCII",
          className: "max-h-96 rounded-lg border",
        }}
      >
        <TableHeader className="sticky top-0 bg-muted">
          <TableRow>
            <TableHead scope="col">Carácter</TableHead>
            <TableHead scope="col" className="text-right">
              <span className="@[27rem]:hidden" aria-hidden>
                Dec.
              </span>
              <span className="sr-only @[27rem]:not-sr-only">Decimal</span>
            </TableHead>
            <TableHead scope="col" className="text-right">
              <span className="@[27rem]:hidden" aria-hidden>
                Hex.
              </span>
              <span className="sr-only @[27rem]:not-sr-only">Hexadecimal</span>
            </TableHead>
            <TableHead scope="col" className="text-right">
              Binario
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className="text-right font-mono">
          {rows.map(({ code, symbol, name, binary, hex }) => (
            <TableRow key={code}>
              <th scope="row" className="text-left font-medium text-signal">
                {symbol}
                {name && (
                  <span className="block font-sans font-normal text-muted-foreground [overflow-wrap:anywhere] @[31rem]:ml-2 @[31rem]:inline">
                    {name}
                  </span>
                )}
              </th>
              <TableCell>{code}</TableCell>
              <TableCell>{hex}</TableCell>
              <TableCell>{binary}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </section>
  );
}
