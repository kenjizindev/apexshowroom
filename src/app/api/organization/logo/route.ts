import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { getAppContext } from "@/lib/auth/context";
import { MAX_UPLOAD_BYTES, sniffImage } from "@/lib/media";
import { MEDIA_BUCKET } from "@/lib/vehicles";
import { exceedsBodyLimit, hasSameOrigin } from "@/lib/request-security";

const json = (error: string, status: number) => NextResponse.json({ error }, { status });

/** Logotipo da loja: só administrador (o banco também confere). */
export async function POST(request: NextRequest) {
  if (!hasSameOrigin(request)) return json("Origem da solicitação inválida.", 403);
  if (exceedsBodyLimit(request, MAX_UPLOAD_BYTES + 64 * 1024, true)) return json("Arquivo grande demais.", 413);
  const ctx = await getAppContext();
  if (!ctx) return json("Entre novamente.", 401);
  if (!ctx.membership || ctx.membership.role !== "admin") return json("Só o administrador altera o logotipo.", 403);

  let form: FormData;
  try { form = await request.formData(); } catch { return json("Não foi possível ler o arquivo enviado.", 400); }
  const file = form.get("file");
  if (!(file instanceof File)) return json("Nenhum arquivo recebido.", 400);
  if (file.size > MAX_UPLOAD_BYTES) return json("Arquivo grande demais.", 413);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniffImage(bytes);
  if (!kind) return json("Formato não aceito. Use JPG, PNG ou WebP.", 415);

  const org = ctx.membership.org;
  const path = `${org.id}/logo/${crypto.randomUUID()}.${kind.ext}`;
  const { error: uploadError } = await ctx.supabase.storage.from(MEDIA_BUCKET).upload(path, bytes, {
    contentType: kind.mime,
    cacheControl: "31536000",
    upsert: false,
  });
  if (uploadError) return json("Não foi possível guardar o logotipo.", 502);

  const { data: before } = await ctx.supabase.from("organizations").select("logo_path").eq("id", org.id).maybeSingle();
  const { data, error } = await ctx.supabase.from("organizations").update({ logo_path: path }).eq("id", org.id).select("id");
  if (error || !data?.length) {
    await ctx.supabase.storage.from(MEDIA_BUCKET).remove([path]);
    return json("Não foi possível salvar o logotipo.", 500);
  }
  const old = (before as { logo_path: string | null } | null)?.logo_path;
  if (old) await ctx.supabase.storage.from(MEDIA_BUCKET).remove([old]);
  revalidatePath("/v/[slug]", "page");
  return NextResponse.json({ path });
}
