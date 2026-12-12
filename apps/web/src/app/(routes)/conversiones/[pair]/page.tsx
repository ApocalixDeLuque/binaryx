import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ConversionFallback, GuideExample, GuideLinks } from "@/components/conversion-guide";
import { ConversionPanel } from "@/components/conversion-panel";
import { StructuredData } from "@/components/structured-data";
import { conversionGuides } from "@/lib/conversion-guides";
import { pageMetadata } from "@/lib/seo";

export const dynamicParams = false;

type GuideProps = { params: Promise<{ pair: string }> };

export function generateStaticParams() {
  return conversionGuides.map(({ slug }) => ({ pair: slug }));
}

async function getGuide({ params }: GuideProps) {
  const { pair } = await params;
  return conversionGuides.find(({ slug }) => slug === pair) ?? notFound();
}

export async function generateMetadata(props: GuideProps): Promise<Metadata> {
  const guide = await getGuide(props);
  return pageMetadata(guide.href, `${guide.label} paso a paso`, guide.description);
}

export default async function ConversionGuidePage(props: GuideProps) {
  const guide = await getGuide(props);

  return (
    <main id="main" className="bx-page" tabIndex={-1}>
      <h1 className="bx-title">{guide.label}</h1>
      <ConversionFallback />
      <ConversionPanel
        key={guide.slug}
        initialFrom={guide.from}
        initialTo={guide.to}
        initialInput={guide.input}
      />
      <GuideExample guide={guide} />
      <GuideLinks current={guide} />
      <StructuredData
        type="LearningResource"
        href={guide.href}
        name={guide.label}
        description={guide.description}
        topic={`Conversión de ${guide.label.toLowerCase()}`}
      />
    </main>
  );
}
