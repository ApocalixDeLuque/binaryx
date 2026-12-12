import { BinaryGlossary } from "@/components/binary-glossary";
import { ByteReference } from "@/components/byte-reference";
import { BitChallenge, FinalChallenge } from "@/components/learning-exercises";
import { LessonList } from "@/components/learning-progress";
import { StructuredData } from "@/components/structured-data";
import { course, courseMetadata, topics } from "@/lib/learning-path";
import "./learn.css";

export const metadata = courseMetadata;

export default function Learn() {
  return (
    <main id="main" tabIndex={-1} className="bx-page bx-study">
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2">
        <h1 className="bx-title">{course.name}</h1>
        <nav aria-label="Recursos" className="flex flex-wrap gap-x-5 text-sm">
          <a href="#tabla" className="bx-study-link inline-flex min-h-11 items-center">
            Tabla de conversiones
          </a>
          <a href="#glosario" className="bx-study-link inline-flex min-h-11 items-center">
            Glosario
          </a>
          <a href="#reto" className="bx-study-link inline-flex min-h-11 items-center">
            Reto final
          </a>
        </nav>
      </div>
      <div className="bx-study-start">
        <LessonList topics={topics} />
        <BitChallenge />
      </div>
      <ByteReference />
      <BinaryGlossary />
      <FinalChallenge />
      <a href="#main" className="bx-study-link mt-6 inline-flex min-h-11 items-center">
        Volver a las lecciones
      </a>
      <StructuredData
        type="LearningResource"
        {...course}
        topic="Sistema binario"
        resource="Curso con ejercicios"
      />
    </main>
  );
}
