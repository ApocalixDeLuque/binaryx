import { ConversionFallback, GuideLinks } from "@/components/conversion-guide";
import { ConversionPanel } from "@/components/conversion-panel";
import { StructuredData } from "@/components/structured-data";
import { pageMetadata } from "@/lib/seo";

const tool = {
  href: "/conversiones",
  name: "Conversor de bases",
  description:
    "Convierte enteros y fracciones entre decimal, binario, octal y hexadecimal. Consulta ejemplos resueltos y tablas de equivalencias para cada base.",
};

export const metadata = pageMetadata(tool.href, "Conversor de bases numéricas", tool.description);

export default function ConversionesPage() {
  return (
    <main id="main" className="bx-page" tabIndex={-1}>
      <h1 className="bx-title">Conversor de bases</h1>
      <ConversionFallback />
      <ConversionPanel />
      <GuideLinks />
      <StructuredData type="WebApplication" {...tool} />
    </main>
  );
}
