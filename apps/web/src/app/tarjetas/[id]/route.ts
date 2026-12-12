import { ImageResponse } from "next/og";
import { publicEntries } from "@/lib/catalog";
import { card } from "./card";

export const dynamic = "force-static";

const cards = new Map(
  publicEntries.map((entry) => [entry.href.slice(1).replaceAll("/", "-") + ".png", entry]),
);

export function generateStaticParams() {
  return Array.from(cards.keys(), (id) => ({ id }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const entry = cards.get(id);
  if (!entry) return new Response(null, { status: 404 });

  return new ImageResponse(card(entry), { width: 1200, height: 630 });
}
