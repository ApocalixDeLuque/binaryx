import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LessonList, LessonPractice } from "@/components/learning-progress";
import { LessonTable } from "@/components/lesson-table";
import { StructuredData } from "@/components/structured-data";
import { lessonMetadata, topics } from "@/lib/learning-path";
import { lessons } from "@/lib/lessons";
import "../learn.css";

const related: Record<string, { href: Route; label: string }> = {
  bits: { href: "/texto-binario", label: "Leer letras en binario" },
  bases: { href: "/bases-2-36", label: "Probar bases de 2 a 36" },
  conversiones: { href: "/bases-2-36", label: "Convertir una lista de números" },
  "octal-y-hexadecimal": { href: "/texto-binario", label: "Ver los bytes de un texto" },
  fracciones: { href: "/ieee-754", label: "Explorar la precisión de un número" },
  "numeros-con-signo": { href: "/operaciones-bit-a-bit", label: "Comparar bits con y sin signo" },
  "suma-y-resta": { href: "/operaciones-bit-a-bit", label: "Consultar las tablas de verdad" },
  multiplicacion: { href: "/operaciones-bit-a-bit", label: "Desplazar bits" },
  "punto-fijo": { href: "/ieee-754", label: "Comparar con el punto flotante" },
  bytes: { href: "/bits-y-bytes", label: "Calcular el tamaño de los datos" },
};

export const dynamicParams = false;
type Props = { params: Promise<{ tema: string }> };

export function generateStaticParams() {
  return topics.map(({ slug }) => ({ tema: slug }));
}

async function findLesson({ params }: Props) {
  const { tema } = await params;
  return lessons.find(({ slug }) => slug === tema) ?? notFound();
}

export async function generateMetadata(props: Props) {
  return lessonMetadata(await findLesson(props));
}

export default async function LessonPage(props: Props) {
  const lesson = await findLesson(props);
  const i = lessons.indexOf(lesson);
  const next = lessons[i + 1];
  const previous = lessons[i - 1];
  const extra = related[lesson.slug];
  return (
    <main id="main" tabIndex={-1} className="bx-page bx-study bx-reading">
      <aside>
        <Link
          href="/aprender"
          className="inline-flex min-h-11 items-center gap-2 text-sm font-medium hover:underline"
        >
          <ArrowLeft size={16} aria-hidden />
          Todo el curso
        </Link>
        <LessonList topics={topics} current={lesson.slug} />
      </aside>
      <article>
        <Link
          id="repaso"
          href="/aprender#reto"
          className="bx-study-link hidden min-h-11 items-center gap-2 target:inline-flex"
        >
          <ArrowLeft size={16} aria-hidden />
          Volver al reto
        </Link>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 text-sm text-muted-foreground">
          <span>
            Lección {i + 1} de {lessons.length}
          </span>
          <a className="bx-study-link inline-flex min-h-11 items-center" href="#practica">
            Ir a la práctica
          </a>
        </div>
        <h1 className="bx-title">{lesson.title}</h1>
        <p className="mt-2 text-muted-foreground">{lesson.summary}</p>
        {lesson.sections.map(({ title, body, steps, table }) => (
          <section key={title} className="bx-chapter">
            <h2 className="bx-section-title">{title}</h2>
            {body.map((line) => (
              <p key={line}>{line}</p>
            ))}
            {steps && (
              <ol>
                {steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            )}
            {table && (
              <LessonTable name={table.caption}>
                <caption>{table.caption}</caption>
                <thead>
                  <tr>
                    {table.columns.map((name, column) => (
                      <th scope="col" key={column}>
                        {name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {table.rows.map((row, r) => (
                    <tr key={r}>
                      {row.map((cell, c) =>
                        c === 0 ? (
                          <th key={c} scope="row">
                            {cell}
                          </th>
                        ) : (
                          <td key={c}>{cell}</td>
                        ),
                      )}
                    </tr>
                  ))}
                </tbody>
              </LessonTable>
            )}
          </section>
        ))}
        <nav className="mt-5 flex flex-wrap gap-x-6 text-sm" aria-label="Ejemplos de la lección">
          <Link
            href={lesson.tool.href as Route}
            prefetch={false}
            className="bx-study-link inline-flex min-h-11 items-center"
          >
            {lesson.tool.label}
          </Link>
          {extra && (
            <Link
              href={extra.href}
              prefetch={false}
              className="bx-study-link inline-flex min-h-11 items-center"
            >
              {extra.label}
            </Link>
          )}
          {lesson.guide && (
            <Link
              href={lesson.guide as Route}
              prefetch={false}
              className="bx-study-link inline-flex min-h-11 items-center"
            >
              Ver ejemplo resuelto
            </Link>
          )}
        </nav>
        <LessonPractice key={lesson.slug} slug={lesson.slug} questions={lesson.questions} />
        <nav aria-label="Cambiar de lección" className="bx-next-topic">
          <Link href={previous ? `/aprender/${previous.slug}` : "/aprender"}>
            <ArrowLeft size={16} aria-hidden />
            {previous?.title ?? "Todas las lecciones"}
          </Link>
          <Link href={next ? `/aprender/${next.slug}` : "/aprender#reto"}>
            {next ? `Siguiente · ${next.title}` : "Resolver el reto final"}
            <ArrowRight size={16} aria-hidden />
          </Link>
        </nav>
        <nav
          aria-label="Consulta rápida"
          className="mt-6 flex flex-wrap gap-x-5 border-t pt-3 text-sm"
        >
          <Link href="/aprender#tabla" className="bx-study-link inline-flex min-h-11 items-center">
            Tabla de conversiones
          </Link>
          <Link
            href="/aprender#glosario"
            className="bx-study-link inline-flex min-h-11 items-center"
          >
            Glosario
          </Link>
        </nav>
      </article>
      <StructuredData
        type="LearningResource"
        name={lesson.title}
        href={`/aprender/${lesson.slug}`}
        description={lesson.summary}
        topic={lesson.title}
        resource="Lección con práctica"
      />
    </main>
  );
}
