import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { UUID_RE } from "@/lib/media";
import { exceedsBodyLimit, hasSameOrigin, isValidGlb } from "@/lib/request-security";

const bucket = "vehicle-models";
const MAX_GLB_BYTES = 30 * 1024 * 1024;
const json = (error: string, status: number) => NextResponse.json({ error }, { status });
const isKind = (kind: unknown): kind is "exterior" | "interior" => kind === "exterior" || kind === "interior";

async function getVehicle(id: string) {
  const db = await createClient();
  const { data: auth } = await db.auth.getClaims();
  if (!auth?.claims?.sub) return { error: json("Entre novamente para enviar o modelo.", 401) } as const;
  const { data: vehicle } = await db.from("vehicles").select("id,organization_id,slug").eq("id", id).maybeSingle();
  if (!vehicle) return { error: json("Veículo não encontrado.", 404) } as const;
  return { db, vehicle } as const;
}

/** Step 1: issue a one-file, short-lived Storage upload URL after session/RLS validation. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!hasSameOrigin(request)) return json("Origem da solicitação inválida.", 403);
  if (exceedsBodyLimit(request, 4096)) return json("Solicitação grande demais.", 413);
  const { id } = await params;
  if (!UUID_RE.test(id)) return json("Veículo inválido.", 400);
  let body: { kind?: unknown; size?: unknown };
  try { body = await request.json(); } catch { return json("Solicitação inválida.", 400); }
  if (!isKind(body.kind)) return json("Escolha interior ou exterior.", 400);
  if (!Number.isInteger(body.size) || Number(body.size) < 20 || Number(body.size) > MAX_GLB_BYTES) {
    return json("O arquivo deve ser GLB e ter até 30 MB.", 413);
  }

  const access = await getVehicle(id);
  if ("error" in access) return access.error;
  const { db, vehicle } = access;
  const path = `${vehicle.organization_id}/vehicles/${id}/${body.kind}-${crypto.randomUUID()}.glb`;
  const { data, error } = await db.storage.from(bucket).createSignedUploadUrl(path, { upsert: false });
  if (error || !data) return json("Não foi possível autorizar o envio ao Storage.", 502);
  return NextResponse.json({ path, token: data.token });
}

/** Step 2: read/validate the stored GLB, then attach it to the vehicle record. */
export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!hasSameOrigin(request)) return json("Origem da solicitação inválida.", 403);
  if (exceedsBodyLimit(request, 4096)) return json("Solicitação grande demais.", 413);
  const { id } = await params;
  if (!UUID_RE.test(id)) return json("Veículo inválido.", 400);
  let body: { kind?: unknown; path?: unknown };
  try { body = await request.json(); } catch { return json("Solicitação inválida.", 400); }
  if (!isKind(body.kind) || typeof body.path !== "string") return json("Dados do modelo inválidos.", 400);

  const access = await getVehicle(id);
  if ("error" in access) return access.error;
  const { db, vehicle } = access;
  const expectedPath = new RegExp(`^${vehicle.organization_id}/vehicles/${id}/${body.kind}-[0-9a-f-]{36}\\.glb$`, "i");
  if (!expectedPath.test(body.path)) return json("Caminho do arquivo inválido.", 400);

  const { data: file, error: downloadError } = await db.storage.from(bucket).download(body.path);
  if (downloadError || !file || file.size > MAX_GLB_BYTES) {
    await db.storage.from(bucket).remove([body.path]);
    return json("O arquivo não chegou completo ao Storage.", 413);
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!isValidGlb(bytes)) {
    await db.storage.from(bucket).remove([body.path]);
    return json("Arquivo GLB inválido ou incompleto.", 415);
  }

  const column = body.kind === "exterior" ? "exterior_path" : "interior_path";
  const { data: old } = await db.from("vehicle_models_3d").select("exterior_path,interior_path").eq("vehicle_id", id).maybeSingle();
  const existing = old as { exterior_path: string | null; interior_path: string | null } | null;
  const { error } = await db.from("vehicle_models_3d").upsert({
    vehicle_id: id,
    organization_id: vehicle.organization_id,
    exterior_path: body.kind === "exterior" ? body.path : existing?.exterior_path ?? null,
    interior_path: body.kind === "interior" ? body.path : existing?.interior_path ?? null,
  }, { onConflict: "vehicle_id" });
  if (error) {
    await db.storage.from(bucket).remove([body.path]);
    return json("Falha ao registrar o modelo.", 500);
  }
  const oldPath = existing?.[column];
  if (oldPath) await db.storage.from(bucket).remove([oldPath]);
  revalidatePath(`/v/${vehicle.slug}`);
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!hasSameOrigin(request)) return json("Origem da solicitação inválida.", 403);
  const { id } = await params;
  if (!UUID_RE.test(id)) return json("Veículo inválido.", 400);
  const kind = request.nextUrl.searchParams.get("kind");
  if (!isKind(kind)) return json("Vista inválida.", 400);
  const access = await getVehicle(id);
  if ("error" in access) return access.error;
  const { db, vehicle } = access;
  const column = kind === "exterior" ? "exterior_path" : "interior_path";
  const { data: model } = await db.from("vehicle_models_3d").select("exterior_path,interior_path").eq("vehicle_id", id).maybeSingle();
  if (!model) return json("Modelo não encontrado.", 404);
  const oldPath = model[column];
  const otherPath = kind === "exterior" ? model.interior_path : model.exterior_path;
  const { error } = otherPath
    ? await db.from("vehicle_models_3d").update({ [column]: null }).eq("vehicle_id", id)
    : await db.from("vehicle_models_3d").delete().eq("vehicle_id", id);
  if (error) return json("Não foi possível remover o modelo.", 500);
  if (oldPath) await db.storage.from(bucket).remove([oldPath]);
  revalidatePath(`/v/${vehicle.slug}`);
  return NextResponse.json({ ok: true });
}
