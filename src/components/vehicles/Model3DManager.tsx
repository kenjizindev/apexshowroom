"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

export function Model3DManager({vehicleId,models}:{vehicleId:string;models:{exterior:string|null;interior:string|null}}) {
  const router=useRouter();const [busy,setBusy]=useState(false);const [message,setMessage]=useState("");
  const exterior=useRef<HTMLInputElement>(null);const interior=useRef<HTMLInputElement>(null);
  async function upload(kind:"exterior"|"interior",file?:File) {
    if(!file)return;if(file.size>30*1024*1024){setMessage("O arquivo passa do limite de 30 MB.");return;}setBusy(true);setMessage("");const form=new FormData();form.append("kind",kind);form.append("file",file);
    try{const res=await fetch(`/api/vehicles/${vehicleId}/models`,{method:"POST",body:form});const data=await res.json().catch(()=>({}));if(!res.ok){setMessage(data.error??`Falha no envio (HTTP ${res.status}).`);return;}router.refresh();}catch{setMessage("Não consegui conectar ao servidor. Confira sua conexão e tente novamente.");}finally{setBusy(false);}
  }
  async function remove(kind:"exterior"|"interior") {setBusy(true);const res=await fetch(`/api/vehicles/${vehicleId}/models?kind=${kind}`,{method:"DELETE"});setBusy(false);if(!res.ok)setMessage("Não foi possível remover o modelo.");router.refresh();}
  const row=(kind:"exterior"|"interior",label:string,path:string|null,ref:typeof exterior)=><div className="flex flex-wrap items-center justify-between gap-3 border-b border-rule py-3 last:border-0"><div className="min-w-0"><p className="text-ink">{label}</p><p className="max-w-full truncate text-small text-faint">{path?"Modelo GLB enviado":"Sem modelo real · aparece a demonstração"}</p></div><div className="flex gap-2"><input ref={ref} type="file" accept=".glb,model/gltf-binary" className="sr-only" onChange={e=>{void upload(kind,e.target.files?.[0]);e.currentTarget.value="";}}/><button type="button" disabled={busy} onClick={()=>ref.current?.click()} className="h-9 rounded-full border border-control px-3 text-xs text-ink disabled:opacity-50">{path?"Trocar GLB":"Enviar GLB"}</button>{path&&<button type="button" disabled={busy} onClick={()=>void remove(kind)} className="h-9 rounded-full border border-control px-3 text-xs text-muted disabled:opacity-50">Remover</button>}</div></div>;
  return <div><p className="mb-2 text-small text-muted">Arquivos .glb de até 30 MB. Envie cada vista separadamente; sem arquivo, o showroom usa a simulação provisória.</p>{row("exterior","Modelo externo",models.exterior,exterior)}{row("interior","Modelo interno",models.interior,interior)}{message&&<p role="alert" className="mt-3 text-sm text-negative">{message}</p>}{busy&&<p aria-live="polite" className="mt-2 text-small text-muted">Enviando modelo…</p>}</div>;
}
