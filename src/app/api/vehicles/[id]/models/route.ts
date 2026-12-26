import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { UUID_RE } from "@/lib/media";
import { exceedsBodyLimit, hasSameOrigin, isValidGlb } from "@/lib/request-security";

const bucket="vehicle-models";
const json=(error:string,status:number)=>NextResponse.json({error},{status});
export async function POST(request:NextRequest,{params}:{params:Promise<{id:string}>}) {
  if(!hasSameOrigin(request))return json("Origem da solicitação inválida.",403);
  if(exceedsBodyLimit(request,30*1024*1024+64*1024,true))return json("Arquivo grande demais.",413);
  const {id}=await params;if(!UUID_RE.test(id))return json("Veículo inválido.",400);
  const db=await createClient();const {data:auth}=await db.auth.getClaims();if(!auth?.claims?.sub)return json("Entre novamente para enviar o modelo.",401);
  const {data:vehicle}=await db.from("vehicles").select("id,organization_id,slug").eq("id",id).maybeSingle();if(!vehicle)return json("Veículo não encontrado.",404);
  let form:FormData;try{form=await request.formData();}catch{return json("O envio foi interrompido antes de chegar completo. Confira o limite do servidor e tente novamente.",413);}
  const kind=String(form.get("kind")??"");const file=form.get("file");
  if(!["exterior","interior"].includes(kind))return json("Escolha interior ou exterior.",400);
  if(!(file instanceof File)||file.size<16||file.size>30*1024*1024)return json("O arquivo deve ser GLB e ter até 30 MB.",413);
  const bytes=new Uint8Array(await file.arrayBuffer());if(!isValidGlb(bytes))return json("Arquivo GLB inválido ou incompleto.",415);
  const path=`${vehicle.organization_id}/vehicles/${id}/${kind}-${crypto.randomUUID()}.glb`;
  const {error:uploadError}=await db.storage.from(bucket).upload(path,bytes,{contentType:"model/gltf-binary",cacheControl:"31536000",upsert:false});if(uploadError)return json("Não foi possível guardar o modelo.",502);
  const column=kind==="exterior"?"exterior_path":"interior_path";
  const {data:old}=await db.from("vehicle_models_3d").select("exterior_path,interior_path").eq("vehicle_id",id).maybeSingle();
  const existing=old as {exterior_path:string|null;interior_path:string|null}|null;
  const {error}=await db.from("vehicle_models_3d").upsert({vehicle_id:id,organization_id:vehicle.organization_id,exterior_path:kind==="exterior"?path:existing?.exterior_path??null,interior_path:kind==="interior"?path:existing?.interior_path??null},{onConflict:"vehicle_id"});
  if(error){await db.storage.from(bucket).remove([path]);return json("Falha ao registrar o modelo.",500);}
  const oldPath=(old as Record<string,string|null>|null)?.[column];if(oldPath)await db.storage.from(bucket).remove([oldPath]);
  revalidatePath(`/v/${vehicle.slug}`);return NextResponse.json({ok:true});
}
export async function DELETE(request:NextRequest,{params}:{params:Promise<{id:string}>}) {
  if(!hasSameOrigin(request))return json("Origem da solicitação inválida.",403);
  const {id}=await params;if(!UUID_RE.test(id))return json("Veículo inválido.",400);
  const db=await createClient();const {data:auth}=await db.auth.getClaims();if(!auth?.claims?.sub)return json("Entre novamente.",401);
  const kind=request.nextUrl.searchParams.get("kind");if(!["exterior","interior"].includes(kind??""))return json("Vista inválida.",400);
  const {data:vehicle}=await db.from("vehicles").select("slug").eq("id",id).maybeSingle();if(!vehicle)return json("Veículo não encontrado.",404);
  const col=kind==="exterior"?"exterior_path":"interior_path";
  const {data:model}=await db.from("vehicle_models_3d").select("*").eq("vehicle_id",id).maybeSingle();if(!model)return json("Modelo não encontrado.",404);
  const path=(model as Record<string,string|null>)[col];
  const remaining=kind==="exterior"?(model as any).interior_path:(model as any).exterior_path;
  if(!remaining)await db.from("vehicle_models_3d").delete().eq("vehicle_id",id);
  else await db.from("vehicle_models_3d").update({[col]:null}).eq("vehicle_id",id);
  if(path)await db.storage.from(bucket).remove([path]);
  revalidatePath(`/v/${vehicle.slug}`);return NextResponse.json({ok:true});
}
