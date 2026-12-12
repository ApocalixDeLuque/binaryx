"use client";

import { ArrowUpRight, Search, X } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import type { Entry } from "@/lib/catalog";
import { findEntries } from "@/lib/search";

export function Directory({ entries }: { entries: Entry[] }) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const matches = findEntries(entries, query);
  const filtering = Boolean(query.trim());
  const groups = filtering
    ? ["Resultados"]
    : Array.from(new Set(entries.map((entry) => entry.group)));
  const clear = () => {
    setQuery("");
    input.current?.focus();
  };
  return (
    <>
      <div role="search" className="mt-5 max-w-xl [@media(scripting:none)]:hidden">
        <label htmlFor="buscar" className="text-sm font-medium">
          Buscar por tema o herramienta
        </label>
        <div className="relative mt-1.5">
          <Search
            className="pointer-events-none absolute left-3 top-3.5 size-4 text-muted-foreground"
            aria-hidden
          />
          <Input
            id="buscar"
            ref={input}
            readOnly={!ready}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="pl-10 pr-12"
            type="text"
            autoComplete="off"
            enterKeyHint="search"
            maxLength={100}
            placeholder="Ej. decimal a binario, ASCII, XOR"
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing) return;
              if (event.key === "Escape") clear();
              if (event.key === "Enter" && filtering)
                document.querySelector<HTMLAnchorElement>("#catalogo a")?.click();
            }}
          />
          {query && (
            <button
              type="button"
              onClick={clear}
              aria-label="Borrar búsqueda"
              className="absolute top-0 right-0 flex size-11 items-center justify-center rounded-lg hover:text-signal"
            >
              <X aria-hidden size={18} />
            </button>
          )}
        </div>
        <p role="status" className="mt-2 text-sm text-muted-foreground">
          {filtering &&
            (matches.length === 0
              ? "Sin coincidencias. Prueba con «bytes», «texto» o «binario»."
              : matches.length === 1
                ? "1 resultado"
                : `${matches.length} resultados`)}
        </p>
      </div>
      <div id="catalogo">
        {groups.map((group) => (
          <section key={group} className="mt-7">
            <h2 className="bx-section-title">{group}</h2>
            {matches.length === 0 && (
              <button
                type="button"
                className="min-h-11 text-sm text-signal underline underline-offset-4"
                onClick={clear}
              >
                Ver todas las herramientas
              </button>
            )}
            <ul className="mt-3 grid gap-x-10 md:grid-cols-2">
              {matches
                .filter((entry) => filtering || entry.group === group)
                .map((entry) => (
                  <li className="border-t" key={entry.href}>
                    <Link
                      href={entry.href as Route}
                      prefetch={false}
                      className="group grid grid-cols-[1fr_auto] items-baseline gap-x-3 py-3 text-sm"
                    >
                      <span className="text-base font-medium group-hover:text-signal group-hover:underline underline-offset-4">
                        {entry.title}
                      </span>
                      <ArrowUpRight aria-hidden size={16} className="self-center text-signal" />
                      <span className="mt-1 text-muted-foreground">{entry.summary}</span>
                    </Link>
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
