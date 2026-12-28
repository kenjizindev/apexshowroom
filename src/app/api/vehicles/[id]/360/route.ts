import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { UUID_RE, MAX_UPLOAD_BYTES, sniffImage } from "@/lib/media";
import { exceedsBodyLimit, hasSameOrigin } from "@/lib/request-security";
import { SPIN_BUCKET, SPIN_MAX, SPIN_MIN } from "@/lib/spin";
import { createClient } from "@/lib/supabase/server";

type Params = { params: Promise<{ id: string }> };
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

async function getVehicle(request: NextRequest, { params }: Params) {
  if (!hasSameOrigin(request)) return { error: fail("Origem da solicitação inválida.", 403) } as const;
  const { id } = await params;
  if (!UUID_RE.test(id)) return { error: fail("Veículo inválido.", 400) } as const;
  const db = await createClient();
  const { data: auth } = await db.auth.getClaims();
  if (!auth?.claims?.sub) return { error: fail("Sua sessão terminou. Entre novamente em outra aba e tente de novo.", 401) } as const;
  const { data } = await db.from("vehicles").select("id,organization_id,slug").eq("id", id).maybeSingle();
  if (!data) return { error: fail("Veículo não encontrado.", 404) } as const;
  const vehicle = data as { id: string; organization_id: string; slug: string };
  return { db, vehicle, folder: `${vehicle.organization_id}/vehicles/${id}` } as const;
}

type Access = Extract<Awaited<ReturnType<typeof getVehicle>>, { folder: string }>;

/** Troca o giro inteiro no banco e depois apaga os arquivos que saíram. Lista vazia remove o giro. */
async function replaceSpin({ db, vehicle }: Access, paths: string[]) {
  const { data, error } = await db.rpc("replace_vehicle_360", { p_vehicle: vehicle.id, p_paths: paths });
  if (error) {
    // PGRST202: a função ainda não existe neste banco.
    if (error.code === "PGRST202") return fail("Falta aplicar a atualização do giro 360° no banco de dados.", 503);
    return fail("Não foi possível salvar o giro 360°.", 500);
  }
  const old = (data ?? []) as string[];
  if (old.length) await db.storage.from(SPIN_BUCKET).remove(old);
  revalidatePath(`/v/${vehicle.slug}`);
  return NextResponse.json({ ok: true });
}

/** Passo 1 (uma vez por foto): guarda o arquivo. Ele só aparece para o cliente depois do passo 2. */
export async function POST(request: NextRequest, ctx: Params) {
  if (exceedsBodyLimit(request, MAX_UPLOAD_BYTES + 64 * 1024, true)) return fail("Arquivo grande demais.", 413);
  const access = await getVehicle(request, ctx);
  if ("error" in access) return access.error;
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail("Não foi possível ler o arquivo enviado.", 400);
  }
  const file = form.get("file");
  if (!(file instanceof File) || file.size > MAX_UPLOAD_BYTES) return fail("Envie uma imagem de até 3 MB.", 413);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniffImage(bytes);
  if (!kind) return fail("Formato inválido. Use JPG, PNG ou WebP.", 415);
  const path = `${access.folder}/${crypto.randomUUID()}.${kind.ext}`;
  const { error } = await access.db.storage.from(SPIN_BUCKET).upload(path, bytes, { contentType: kind.mime, cacheControl: "31536000", upsert: false });
  if (error) return fail("Falha ao guardar a imagem.", 502);
  return NextResponse.json({ path });
}

/** Passo 2: com todas as fotos guardadas, elas viram o giro do veículo, na ordem recebida. */
export async function PUT(request: NextRequest, ctx: Params) {
  if (exceedsBodyLimit(request, 16 * 1024)) return fail("Solicitação grande demais.", 413);
  const access = await getVehicle(request, ctx);
  if ("error" in access) return access.error;
  let paths: unknown;
  try {
    paths = ((await request.json()) as { paths?: unknown }).paths;
  } catch {
    return fail("Solicitação inválida.", 400);
  }
  if (!Array.isArray(paths) || paths.length < SPIN_MIN || paths.length > SPIN_MAX) return fail(`O giro precisa de ${SPIN_MIN} a ${SPIN_MAX} fotos.`, 400);
  const expected = new RegExp(`^${access.folder}/[0-9a-f-]{36}\\.(webp|jpg|png)$`);
  if (!paths.every((p): p is string => typeof p === "string" && expected.test(p)) || new Set(paths).size !== paths.length) return fail("Lista de fotos inválida.", 400);
  return replaceSpin(access, paths);
}

export async function DELETE(request: NextRequest, ctx: Params) {
  const access = await getVehicle(request, ctx);
  if ("error" in access) return access.error;
  return replaceSpin(access, []);
}
