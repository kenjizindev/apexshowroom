import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { dbErrorMessage } from "@/lib/actions";
import { MAX_UPLOAD_BYTES, UUID_RE, sniffImage } from "@/lib/media";
import { createClient } from "@/lib/supabase/server";
import { MEDIA_BUCKET } from "@/lib/vehicles";
import { exceedsBodyLimit, hasSameOrigin } from "@/lib/request-security";

const json = (error: string, status: number) => NextResponse.json({ error }, { status });

/** Recebe UMA foto já reduzida pelo navegador, guarda no Storage e registra na galeria do veículo. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!hasSameOrigin(request)) return json("Origem da solicitação inválida.", 403);
  if (exceedsBodyLimit(request, MAX_UPLOAD_BYTES + 64 * 1024, true)) return json("A foto ultrapassa o limite de envio.", 413);
  const { id } = await params;
  if (!UUID_RE.test(id)) return json("Veículo inválido.", 400);

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims?.sub) return json("Entre novamente para enviar fotos.", 401);

  // O RLS só devolve o veículo se ele for de uma loja do usuário: a pasta do arquivo sai DAQUI, não do cliente.
  const { data: vehicle } = await supabase.from("vehicles").select("id, organization_id, slug").eq("id", id).maybeSingle();
  if (!vehicle) return json("Veículo não encontrado.", 404);

  let form: FormData;
  try { form = await request.formData(); } catch { return json("Não foi possível ler o arquivo enviado.", 400); }
  const file = form.get("file");
  if (!(file instanceof File)) return json("Nenhuma foto recebida.", 400);
  if (file.size > MAX_UPLOAD_BYTES) return json("A foto continua grande demais depois de reduzida. Tente outra.", 413);

  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniffImage(bytes);
  if (!kind) return json("Formato não aceito. Use JPG, PNG ou WebP.", 415);

  const path = `${vehicle.organization_id}/vehicles/${id}/${crypto.randomUUID()}.${kind.ext}`;
  const { error: uploadError } = await supabase.storage.from(MEDIA_BUCKET).upload(path, bytes, {
    contentType: kind.mime,
    cacheControl: "31536000",
    upsert: false,
  });
  if (uploadError) return json("Não foi possível guardar a foto. Tente de novo.", 502);

  const { data: row, error } = await supabase
    .from("vehicle_images")
    .insert({ organization_id: vehicle.organization_id, vehicle_id: id, storage_path: path })
    .select("id")
    .single();
  if (error) {
    await supabase.storage.from(MEDIA_BUCKET).remove([path]); // não deixa arquivo órfão
    const limit = error.message.includes("image_limit_reached");
    return json(limit ? "Este veículo já tem o máximo de 20 fotos." : dbErrorMessage(error), limit ? 409 : 500);
  }
  revalidatePath(`/v/${vehicle.slug}`);
  return NextResponse.json({ id: row.id, path });
}
