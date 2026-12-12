import { siteUrl } from "@/lib/seo";

type StructuredDataProps = {
  href: string;
  name: string;
  description: string;
} & (
  | { type: "LearningResource"; topic: string; resource?: string }
  | { type: "WebApplication" }
  | { type: "CollectionPage"; items: { title: string; href: string }[] }
);

function parentPage(path: string) {
  if (path.startsWith("/aprender/")) return { name: "Aprender", path: "/aprender" };
  if (path.startsWith("/conversiones/")) return { name: "Conversiones", path: "/conversiones" };
  if (["/", "/conversiones", "/operaciones", "/aprender", "/herramientas"].includes(path))
    return null;
  return { name: "Herramientas", path: "/herramientas" };
}

function details(props: StructuredDataProps) {
  switch (props.type) {
    case "LearningResource":
      return {
        learningResourceType: props.resource ?? "Ejemplo resuelto",
        about: { "@type": "Thing", name: props.topic },
      };
    case "WebApplication":
      return {
        applicationCategory: "EducationalApplication",
        operatingSystem: "Web",
        browserRequirements: "JavaScript",
      };
    case "CollectionPage":
      return {
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: props.items.length,
          itemListElement: props.items.map(({ href, title }, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: title,
            url: siteUrl(href),
          })),
        },
      };
    default: {
      const exhaustive: never = props;
      return exhaustive;
    }
  }
}

export function StructuredData(props: StructuredDataProps) {
  const url = siteUrl(props.href);
  const parent = parentPage(props.href);
  const chain = [
    { name: "Binaryx", path: "/" },
    ...(parent ? [parent] : []),
    { name: props.name, path: props.href },
  ];
  const website = {
    "@type": "WebSite",
    "@id": siteUrl("/#website"),
    name: "Binaryx",
    url: siteUrl("/"),
    inLanguage: "es",
  };
  const entity = {
    "@type": props.type,
    "@id": url + "#contenido",
    name: props.name,
    inLanguage: "es",
    url,
    description: props.description,
    isAccessibleForFree: true,
    isPartOf: { "@id": website["@id"] },
    ...details(props),
  };
  const breadcrumbs = {
    "@type": "BreadcrumbList",
    "@id": url + "#ruta",
    itemListElement: chain.map(({ name, path }, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name,
      item: siteUrl(path),
    })),
  };
  const data = {
    "@context": "https://schema.org",
    "@graph": [website, entity, ...(props.href === "/" ? [] : [breadcrumbs])],
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replaceAll("<", "\\u003c") }}
    />
  );
}
