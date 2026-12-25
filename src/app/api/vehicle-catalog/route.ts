import { NextRequest, NextResponse } from "next/server";

const API = "https://fleetcatalog.disturbingbyte.pt/v1";
const CACHE = "public, s-maxage=86400, stale-while-revalidate=604800";
type CatalogItem = Record<string, unknown> & { id?: string; name?: string };

export async function GET(request: NextRequest) {
  const p = new URL(request.url).searchParams;
  const kind = p.get("kind");
  const id = p.get("id");
  const year = p.get("year");
  let path: string;
  const search = p.get("search") ?? "";
  const page = Math.max(1, Math.min(100, Number(p.get("page") ?? 1) || 1));
  if (kind === "brands") path = `/makes?search=${encodeURIComponent(search)}&page=${page}&pageSize=100`;
  else if (kind === "models" && id) path = `/makes/${encodeURIComponent(id)}/models?search=${encodeURIComponent(search)}&page=${page}&pageSize=100`;
  else if (kind === "variants" && id && /^\d{4}$/.test(year ?? "")) path = `/models/${encodeURIComponent(id)}/variants?year=${year}&search=${encodeURIComponent(search)}&page=${page}&pageSize=100`;
  else return NextResponse.json({ error: "Consulta inválida." }, { status: 400 });
  try {
    const response = await fetch(`${API}${path}`, { next: { revalidate: 86400 } });
    if (!response.ok) return NextResponse.json({ error: "Catálogo temporariamente indisponível." }, { status: 502 });
    const payload = await response.json();
    const rawItems: CatalogItem[] = Array.isArray(payload) ? payload : Array.isArray(payload.items) ? payload.items : [];
    const items = rawItems
      .filter((item) => item.id !== undefined && item.name !== undefined)
      .map((item) => ({ ...item, id: String(item.id), name: String(item.name) }));
    return NextResponse.json({ items, total: typeof payload.total === "number" ? payload.total : items.length, page, pageSize: 100 }, { headers: { "Cache-Control": CACHE } });
  } catch {
    return NextResponse.json({ error: "Não foi possível consultar o catálogo." }, { status: 502 });
  }
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null) as { id?: unknown } | null;
  if (typeof body?.id !== "string" || !/^[\w-]{1,100}$/.test(body.id)) return NextResponse.json({ error: "Versão inválida." }, { status: 400 });
  try {
    const response = await fetch(`${API}/variants/${encodeURIComponent(body.id)}`, { next: { revalidate: 86400 } });
    if (!response.ok) return NextResponse.json({ error: "Não foi possível carregar a ficha dessa versão." }, { status: 502 });
    return NextResponse.json(await response.json(), { headers: { "Cache-Control": CACHE } });
  } catch {
    return NextResponse.json({ error: "Não foi possível consultar a ficha técnica." }, { status: 502 });
  }
}
