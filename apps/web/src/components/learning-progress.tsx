"use client";

import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import type { Lesson } from "@/lib/lessons";

type Topic = Pick<Lesson, "slug" | "title"> & { total: number };
const storageKey = "binaryx.progreso.v1";
const changed = "binaryx:progreso";

function subscribe(refresh: () => void) {
  window.addEventListener("storage", refresh);
  window.addEventListener(changed, refresh);
  return () => {
    window.removeEventListener("storage", refresh);
    window.removeEventListener(changed, refresh);
  };
}

function readProgress() {
  try {
    return localStorage.getItem(storageKey) ?? "{}";
  } catch {
    return null;
  }
}

function parseProgress(input: string | null): Record<string, number> {
  try {
    const data = JSON.parse(input ?? "{}");
    return data && typeof data === "object" && !Array.isArray(data) ? data : {};
  } catch {
    return {};
  }
}

function count(data: Record<string, number>, slug: string, total: number) {
  const n = data[slug];
  return Number.isInteger(n) && n > 0 && n <= total ? n : 0;
}

function recordAnswer(slug: string, done: number, total: number) {
  const progress = parseProgress(readProgress());
  try {
    progress[slug] = Math.max(done, count(progress, slug, total));
    localStorage.setItem(storageKey, JSON.stringify(progress));
    window.dispatchEvent(new Event(changed));
    return true;
  } catch {
    return false;
  }
}

export function LessonList({ topics, current }: { topics: Topic[]; current?: string }) {
  const raw = useSyncExternalStore(subscribe, readProgress, () => "{}");
  const progress = parseProgress(raw);
  const completed = topics.filter(
    ({ slug, total }) => count(progress, slug, total) === total,
  ).length;
  const pending = topics.find(({ slug, total }) => count(progress, slug, total) < total);
  return (
    <nav aria-label="Lecciones" className="bx-lessons">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className={current ? "font-semibold" : "bx-section-title"}>Lecciones</h2>
        <span className="text-sm text-muted-foreground">
          {completed} de {topics.length} completas
        </span>
      </div>
      <ol>
        {topics.map(({ slug, title, total }, i) => {
          const done = count(progress, slug, total);
          return (
            <li key={slug}>
              <Link
                href={`/aprender/${slug}`}
                prefetch={false}
                aria-current={slug === current ? "page" : undefined}
              >
                <span className="font-mono text-sm tabular-nums text-muted-foreground">
                  {i + 1}
                </span>
                <span>{title}</span>
                {done === total ? (
                  <span className="text-success">
                    <Check size={17} aria-hidden />
                    <span className="sr-only">Completada</span>
                  </span>
                ) : done ? (
                  <span className="text-sm text-signal">
                    {done}/{total}
                  </span>
                ) : !current ? (
                  <ArrowRight size={15} aria-hidden />
                ) : null}
              </Link>
            </li>
          );
        })}
      </ol>
      {!current && (
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          <Button asChild>
            {pending ? (
              <Link href={`/aprender/${pending.slug}`}>
                {completed || count(progress, pending.slug, pending.total)
                  ? "Continuar"
                  : "Primera lección"}{" "}
                <ArrowRight aria-hidden />
              </Link>
            ) : (
              <a href="#reto">
                Resolver el reto final <ArrowRight aria-hidden />
              </a>
            )}
          </Button>
          <p className="text-sm text-muted-foreground">
            {raw === null
              ? "El navegador bloquea el guardado del avance."
              : "El avance se guarda en este navegador."}
          </p>
        </div>
      )}
    </nav>
  );
}

export function LessonPractice({ slug, questions }: Pick<Lesson, "slug" | "questions">) {
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState<number | null>(null);
  const [hint, setHint] = useState(false);
  const [ready, setReady] = useState(false);
  const [saved, setSaved] = useState(true);
  const prompt = useRef<HTMLHeadingElement>(null);
  const total = questions.length;
  const question = questions[index];
  const correct = question !== undefined && answer === question.correct;

  useEffect(() => {
    setIndex(count(parseProgress(readProgress()), slug, total));
    setReady(true);
  }, [slug, total]);

  function goTo(next: number) {
    setAnswer(null);
    setHint(false);
    setIndex(next);
    requestAnimationFrame(() => prompt.current?.focus());
  }

  return (
    <section id="practica" className="bx-practice" aria-labelledby="practica-titulo">
      <h2 className="bx-section-title" id="practica-titulo">
        Ponlo en práctica
      </h2>
      <noscript>
        {questions.map((q) => (
          <details key={q.prompt} className="mt-4">
            <summary>{q.prompt}</summary>
            <p>
              {q.answers[q.correct]}. {q.explanation}
            </p>
          </details>
        ))}
      </noscript>
      {ready &&
        (question ? (
          <>
            <h3 ref={prompt} tabIndex={-1} className="my-4 font-medium">
              <span className="mb-1 block text-sm text-muted-foreground">
                Pregunta {index + 1} de {total}
              </span>
              {question.prompt}
            </h3>
            <div className="flex flex-wrap gap-2">
              {question.answers.map((label, i) => (
                <Button
                  type="button"
                  variant="outline"
                  key={label}
                  aria-pressed={answer === i}
                  className="h-auto min-h-11 max-w-full whitespace-normal wrap-anywhere"
                  aria-disabled={correct}
                  onClick={() => {
                    if (correct) return;
                    setAnswer(i);
                    if (i === question.correct) setSaved(recordAnswer(slug, index + 1, total));
                  }}
                >
                  {label}
                </Button>
              ))}
            </div>
            <div role="status" className="mt-3 text-sm leading-relaxed">
              {correct ? (
                <p>
                  <strong className="text-success">Correcto. </strong>
                  {question.explanation}
                </p>
              ) : answer !== null ? (
                <p>
                  <strong className="text-destructive">Inténtalo de nuevo. </strong>
                  {question.hint}
                </p>
              ) : (
                hint && <p>{question.hint}</p>
              )}
              {!saved && <p>El navegador no pudo guardar tu avance. Puedes seguir practicando.</p>}
            </div>
            {correct ? (
              <Button type="button" className="mt-3" onClick={() => goTo(index + 1)}>
                {index + 1 === total ? "Ver resultado" : "Siguiente pregunta"}{" "}
                <ArrowRight aria-hidden />
              </Button>
            ) : answer !== null ? (
              <details className="mt-1 text-sm">
                <summary className="bx-study-link inline-flex min-h-11 cursor-pointer items-center">
                  Ver explicación
                </summary>
                <p>{question.explanation}</p>
              </details>
            ) : (
              <button
                type="button"
                className="bx-study-link min-h-11"
                aria-expanded={hint}
                onClick={() => setHint(!hint)}
              >
                {hint ? "Ocultar pista" : "Ver pista"}
              </button>
            )}
          </>
        ) : (
          <>
            <h3 ref={prompt} tabIndex={-1} className="mt-4 font-medium">
              Resolviste las {total} preguntas.
            </h3>
            <button type="button" className="bx-study-link min-h-11" onClick={() => goTo(0)}>
              Volver a practicar
            </button>
          </>
        ))}
    </section>
  );
}
