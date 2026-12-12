import type { Entry } from "./catalog";

function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function findEntries(entries: Entry[], query: string) {
  const phrase = normalize(query);
  if (!phrase) return entries;
  const tokens = phrase
    .split(" ")
    .filter(
      (word) =>
        !["a", "en", "de", "y", "el", "la", "un", "una", "como", "convertir", "pasar"].includes(
          word,
        ),
    );
  if (!tokens.length) return entries;
  const matches = entries.flatMap((entry) => {
    const title = normalize(entry.title);
    const words = normalize([title, entry.summary, entry.keywords].join(" ")).split(" ");
    if (
      !tokens.every((token) =>
        words.some((word) => word === token || (token.length > 2 && word.startsWith(token))),
      )
    )
      return [];
    const score =
      title === phrase
        ? 3
        : title.includes(phrase)
          ? 2
          : tokens.every((token) => title.includes(token))
            ? 1
            : 0;
    return [{ entry, score }];
  });
  return matches.sort((a, b) => b.score - a.score).map(({ entry }) => entry);
}
