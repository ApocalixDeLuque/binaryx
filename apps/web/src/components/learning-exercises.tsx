"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Toggle } from "@/components/ui/toggle";

const weights = [8, 4, 2, 1];
const targets = [5, 10, 13, 7, 15];

function sum(n: number) {
  return weights.filter((w) => n & w).join(" + ") || "0";
}

export function BitChallenge() {
  const [n, setNumber] = useState(0);
  const [index, setIndex] = useState(0);
  const [hint, setHint] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const target = targets[index];
  const solved = n === target;
  return (
    <section aria-labelledby="intento" className="bx-bit-lab">
      <h2 className="bx-section-title" id="intento">
        Forma el {target} en binario
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        Un bit es un 0 o un 1. Cambia un 0 a 1 para sumar el valor que tiene debajo.
      </p>
      <div className="my-4 grid grid-cols-4 gap-2" inert={!ready}>
        {weights.map((weight) => (
          <Toggle
            key={weight}
            className="bx-lab-key"
            aria-label={
              n & weight ? `Bit en 1. ${weight} en la suma` : `Bit en 0. ${weight} si lo activas`
            }
            pressed={Boolean(n & weight)}
            onPressedChange={() => setNumber(n ^ weight)}
          >
            <span aria-hidden className="font-mono text-2xl font-medium">
              {Number(Boolean(n & weight))}
            </span>{" "}
            <span aria-hidden className="font-mono text-sm">
              {weight}
            </span>
          </Toggle>
        ))}
      </div>
      <div role="status" className="text-sm leading-relaxed">
        <p className="font-mono text-base">
          {sum(n).includes("+") ? sum(n) + " = " : "Valor actual "}
          {n}
        </p>
        {solved ? (
          <p className="text-success">
            Correcto. {n.toString(2).padStart(4, "0")} en binario vale {target} en decimal.
          </p>
        ) : hint ? (
          <p>Activa los bits que suman {sum(target)}. Deja los demás en 0.</p>
        ) : (
          <p>
            {n > target
              ? `Te pasaste por ${n - target}. Apaga un bit.`
              : `Te falta sumar ${target - n}.`}
          </p>
        )}
      </div>
      <button
        type="button"
        disabled={!ready}
        className="bx-study-link mt-1 min-h-11"
        onClick={() => {
          if (!solved) {
            setHint(!hint);
            return;
          }
          setHint(false);
          setIndex((index + 1) % targets.length);
          setNumber(0);
        }}
      >
        {solved ? "Probar otro número" : hint ? "Ocultar pista" : "Ver pista"}
      </button>
      <noscript>Activa JavaScript para cambiar los bits. En binario, 0101 suma 4 + 1.</noscript>
    </section>
  );
}

const tasks = [
  {
    prompt: "Convierte 00101101 a hexadecimal.",
    answer: "2D",
    hint: "Separa los bits en dos grupos de cuatro.",
    why: "0010 equivale a 2 y 1101 a D, que vale 13.",
    topic: "octal-y-hexadecimal",
    kind: "hex",
  },
  {
    prompt: "Escribe 13 en binario con ocho bits.",
    answer: "00001101",
    hint: "Suma potencias de dos y completa a la izquierda con ceros.",
    why: "13 = 8 + 4 + 1. Solo esas tres posiciones llevan un 1.",
    topic: "conversiones",
    kind: "bits",
  },
  {
    prompt: "¿Qué valor decimal representa 11110110 en complemento a dos de 8 bits?",
    answer: "-10",
    hint: "El bit inicial es 1. Resta 256 al valor sin signo.",
    why: "El valor sin signo es 246. En C2, 246 − 256 = −10.",
    topic: "numeros-con-signo",
    kind: "decimal",
  },
  {
    prompt:
      "Suma 7 + 3 en complemento a dos de 4 bits. ¿Qué número decimal representan los cuatro bits que quedan?",
    answer: "-6",
    hint: "El mayor positivo es 7. Conserva solo los cuatro bits y lee el signo.",
    why: "0111 + 0011 = 1010. Hubo desbordamiento. El resultado matemático es 10, pero 1010 en C2 vale −8 + 2 = −6.",
    topic: "suma-y-resta",
    kind: "decimal",
  },
  {
    prompt: "En punto fijo 4.4 con signo, ¿qué valor decimal tiene 11101000?",
    answer: "-1.5",
    hint: "Lee el byte como entero en C2 y divide entre 16.",
    why: "232 − 256 = −24. Con cuatro bits fraccionarios, −24 ÷ 16 = −1.5.",
    topic: "punto-fijo",
    kind: "decimal",
  },
] as const;

function matches(task: (typeof tasks)[number], input: string) {
  const value = input.trim().toUpperCase();
  if (task.kind === "hex") return value.replace(/^0X/, "").replace(/^0+/, "") === task.answer;
  if (task.kind === "bits") return value.replace(/\s/g, "") === task.answer;
  const decimal = value.replace("−", "-").replace(",", ".");
  return (
    /^-?\d+(?:\.\d+)?$/.test(decimal) &&
    decimal
      .replace(/^-0+(?=\d)/, "-")
      .replace(/(\.\d*?)0+$/, "$1")
      .replace(/\.$/, "") === task.answer
  );
}

const attemptKey = "binaryx.reto.v1";

export function FinalChallenge() {
  const [index, setIndex] = useState(0);
  const [value, setValue] = useState("");
  const [checked, setChecked] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const attempt = JSON.parse(sessionStorage.getItem(attemptKey) ?? "null");
      if (
        Number.isInteger(attempt?.index) &&
        attempt.index >= 0 &&
        attempt.index < tasks.length &&
        typeof attempt.value === "string" &&
        attempt.value.length <= 80
      ) {
        setIndex(attempt.index);
        setValue(attempt.value);
        setChecked(attempt.checked === true);
      }
    } catch {
      // The challenge still works if session storage is blocked or unreadable.
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      if (!index && !value) sessionStorage.removeItem(attemptKey);
      else sessionStorage.setItem(attemptKey, JSON.stringify({ index, value, checked }));
    } catch {
      // Keep this attempt in memory until the user leaves the page.
    }
  }, [ready, index, value, checked]);

  const task = tasks[index];
  const correct = checked && matches(task, value);
  const last = index === tasks.length - 1;
  return (
    <section id="reto" aria-labelledby="reto-titulo">
      <h2 className="bx-section-title" id="reto-titulo">
        Reto final
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Resuelve cinco problemas de conversión, signo y punto fijo sin usar la calculadora.
      </p>
      <noscript>
        {tasks.map((q) => (
          <details className="mt-4" key={q.prompt}>
            <summary>{q.prompt}</summary>
            <p>
              {q.answer}. {q.why}
            </p>
          </details>
        ))}
      </noscript>
      {ready && (
        <form
          className="bx-practice"
          onSubmit={(event) => {
            event.preventDefault();
            if (correct) {
              setValue("");
              setChecked(false);
              setIndex(last ? 0 : index + 1);
              event.currentTarget.querySelector("input")?.focus();
            } else setChecked(true);
          }}
        >
          <label htmlFor="respuesta" className="block font-medium">
            <span className="mb-1 block text-sm text-muted-foreground">
              Problema {index + 1} de {tasks.length}
            </span>
            {task.prompt}
          </label>
          <div className="my-3 flex flex-wrap gap-2">
            <Input
              id="respuesta"
              className="max-w-52 font-mono"
              autoComplete="off"
              maxLength={80}
              spellCheck={false}
              required
              readOnly={correct}
              aria-describedby="comentario"
              aria-invalid={checked && !correct}
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                setChecked(false);
              }}
            />
            <Button type="submit">
              {correct ? (last ? "Volver a empezar" : "Siguiente problema") : "Comprobar"}
            </Button>
          </div>
          <div id="comentario" role="status" className="text-sm leading-relaxed">
            {checked &&
              (correct ? (
                <p>
                  <strong className="text-success">
                    {last ? "Resolviste los cinco problemas." : "Correcto."}
                  </strong>{" "}
                  {task.why}
                </p>
              ) : (
                <p>
                  <strong className="text-destructive">Revisa tu respuesta. </strong>
                  {task.hint}{" "}
                  <a href={`/aprender/${task.topic}#repaso`} className="bx-study-link">
                    Repasar la lección
                  </a>
                </p>
              ))}
          </div>
        </form>
      )}
    </section>
  );
}
