import { StructuredData } from "@/components/structured-data";
import { directory, publicEntries, resources } from "@/lib/catalog";
import { pageMetadata } from "@/lib/seo";
import { Directory } from "./directory";

export const metadata = pageMetadata(
  directory.href,
  "Conversores, calculadoras y guías de binario",
  directory.summary,
);

export default function ToolsPage() {
  const entries = [...publicEntries.filter((entry) => entry.href !== directory.href), ...resources];
  return (
    <main id="main" tabIndex={-1} className="bx-page @container wrap-anywhere">
      <h1 className="bx-title">{directory.title}</h1>
      <Directory entries={entries} />
      <StructuredData
        type="CollectionPage"
        name={directory.title}
        href={directory.href}
        description={directory.summary}
        items={entries.filter((entry) => !entry.href.includes("#"))}
      />
    </main>
  );
}
