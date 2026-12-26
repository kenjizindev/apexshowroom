import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { UUID_RE, sniffImage } from "@/lib/media";
import { exceedsBodyLimit, hasSameOrigin } from "@/lib/request-security";

const bucket="vehicle-360";
const fail=(error:string,status:number)=>NextResponse.json({error},{status});
export async function POST(request:NextRequest,{params}:{params:Promise<{id:string}>}) {
  if(!hasSameOrigin(request))return fail("Origem da solicitação inválida.",403);
  if(exceedsBodyLimit(request,3*1024*1024+64*1024,true))return fail("Arquivo grande demais.",413);
  const {id}=await params; if(!UUID_RE.test(id))return fail("Veículo inválido.",400);
  const db=await createClient(); const {data:auth}=await db.auth.getClaims(); if(!auth?.claims?.sub)return fail("Entre novamente.",401);
  const {data:v}=await db.from("vehicles").select("id,organization_id,slug").eq("id",id).maybeSingle(); if(!v)return fail("Veículo não encontrado.",404);
  const {count}=await db.from("vehicle_360_frames").select("id",{count:"exact",head:true}).eq("vehicle_id",id);
  if((count??0)>=36)return fail("Limite de 36 fotos atingido.",409);
  let form:FormData;try{form=await request.formData();}catch{return fail("Não foi possível ler o arquivo enviado.",400);}
  const file=form.get("file"); if(!(file instanceof File)||file.size>3*1024*1024)return fail("Envie uma imagem de até 3 MB.",413);
  const bytes=new Uint8Array(await file.arrayBuffer()); const kind=sniffImage(bytes); if(!kind)return fail("Formato inválido. Use JPG, PNG ou WebP.",415);
  const path=`${v.organization_id}/vehicles/${id}/${crypto.randomUUID()}.${kind.ext}`;
  const {error:upload}=await db.storage.from(bucket).upload(path,bytes,{contentType:kind.mime,cacheControl:"31536000",upsert:false}); if(upload)return fail("Falha ao guardar a imagem.",502);
  const {error}=await db.from("vehicle_360_frames").insert({organization_id:v.organization_id,vehicle_id:id,storage_path:path,position:count??0});
  if(error){await db.storage.from(bucket).remove([path]);return fail("Falha ao registrar o quadro 360°.",500);}
  revalidatePath(`/v/${v.slug}`); return NextResponse.json({ok:true});
}
export async function DELETE(request:NextRequest,{params}:{params:Promise<{id:string}>}) {
  if(!hasSameOrigin(request))return fail("Origem da solicitação inválida.",403);
  const {id}=await params; if(!UUID_RE.test(id))return fail("Veículo inválido.",400);
  const db=await createClient(); const {data:auth}=await db.auth.getClaims(); if(!auth?.claims?.sub)return fail("Entre novamente.",401);
  const pos=Number(request.nextUrl.searchParams.get("position")); if(!Number.isInteger(pos)||pos<0)return fail("Quadro inválido.",400);
  const {data:v}=await db.from("vehicles").select("slug").eq("id",id).maybeSingle(); if(!v)return fail("Veículo não encontrado.",404);
  const {data:rows}=await db.from("vehicle_360_frames").select("id,storage_path,position").eq("vehicle_id",id).order("position");
  const row=(rows??[])[pos] as {id:string;storage_path:string;position:number}|undefined; if(!row)return fail("Quadro não encontrado.",404);
  await db.from("vehicle_360_frames").delete().eq("id",row.id);
  await db.storage.from(bucket).remove([row.storage_path]);
  for(const [i,item] of (rows??[]).filter((x:any)=>x.id!==row.id).entries()) await db.from("vehicle_360_frames").update({position:i}).eq("id",item.id);
  revalidatePath(`/v/${v.slug}`); return NextResponse.json({ok:true});
}
