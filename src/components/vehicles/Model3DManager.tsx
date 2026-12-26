"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { createPublicClient } from "@/lib/supabase/public";

export function Model3DManager({vehicleId,models}:{vehicleId:string;models:{exterior:string|null;interior:string|null}}) {
  const router=useRouter();const [busy,setBusy]=useState(false);const [message,setMessage]=useState("");
  const exterior=useRef<HTMLInputElement>(null);const interior=useRef<HTMLInputElement>(null);
  async function upload(kind:"exterior"|"interior",file?:File) {
    if(!file)return;
    if(file.size>30*1024*1024){setMessage("O arquivo passa do limite de 30 MB.");return;}
    if(file.size<20){setMessage("O arquivo parece incompleto. Selecione um GLB válido.");return;}
    const header=new DataView(await file.slice(0,12).arrayBuffer());
    if(header.getUint32(0,true)!==0x46546c67||header.getUint32(4,true)!==2||header.getUint32(8,true)!==file.size){setMessage("O arquivo não parece ser um GLB v2 válido.");return;}
    setBusy(true);setMessage("");
    try{
      const grantResponse=await fetch(`/api/vehicles/${vehicleId}/models`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({kind,size:file.size})});
      const grant=await grantResponse.json().catch(()=>({}));
      if(!grantResponse.ok){setMessage(grant.error??`Não foi possível iniciar o envio (HTTP ${grantResponse.status}).`);return;}
      const {error:uploadError}=await createPublicClient().storage.from("vehicle-models").uploadToSignedUrl(grant.path,grant.token,file,{contentType:"model/gltf-binary"});
      if(uploadError){setMessage(`O Supabase não recebeu o modelo: ${uploadError.message}`);return;}
      const finishResponse=await fetch(`/api/vehicles/${vehicleId}/models`,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({kind,path:grant.path})});
      const finish=await finishResponse.json().catch(()=>({}));
      if(!finishResponse.ok){setMessage(finish.error??`O modelo chegou, mas não foi registrado (HTTP ${finishResponse.status}).`);return;}
      router.refresh();
    }catch{setMessage("Não consegui concluir o envio. Confira a conexão e tente novamente.");}finally{setBusy(false);}
  }
  async function remove(kind:"exterior"|"interior") {setBusy(true);const res=await fetch(`/api/vehicles/${vehicleId}/models?kind=${kind}`,{method:"DELETE"});setBusy(false);if(!res.ok)setMessage("Não foi possível remover o modelo.");router.refresh();}
  const row=(kind:"exterior"|"interior",label:string,path:string|null,ref:typeof exterior)=><div className="flex flex-wrap items-center justify-between gap-3 border-b border-rule py-3 last:border-0"><div className="min-w-0"><p className="text-ink">{label}</p><p className="max-w-full truncate text-small text-faint">{path?"Modelo GLB enviado":"Sem modelo real · aparece a demonstração"}</p></div><div className="flex gap-2"><input ref={ref} type="file" accept=".glb,model/gltf-binary" className="sr-only" onChange={e=>{void upload(kind,e.target.files?.[0]);e.currentTarget.value="";}}/><button type="button" disabled={busy} onClick={()=>ref.current?.click()} className="h-9 rounded-full border border-control px-3 text-xs text-ink disabled:opacity-50">{path?"Trocar GLB":"Enviar GLB"}</button>{path&&<button type="button" disabled={busy} onClick={()=>void remove(kind)} className="h-9 rounded-full border border-control px-3 text-xs text-muted disabled:opacity-50">Remover</button>}</div></div>;
  return <div><p className="mb-2 text-small text-muted">Arquivos .glb de até 30 MB. Envie cada vista separadamente; sem arquivo, o showroom usa a simulação provisória.</p>{row("exterior","Modelo externo",models.exterior,exterior)}{row("interior","Modelo interno",models.interior,interior)}{message&&<p role="alert" className="mt-3 text-sm text-negative">{message}</p>}{busy&&<p aria-live="polite" className="mt-2 text-small text-muted">Enviando modelo…</p>}</div>;
}
