"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { SUPABASE_URL } from "@/lib/env";

export function SpinPhotoManager({ vehicleId, frames }: { vehicleId: string; frames: string[] }) {
  const router = useRouter(); const input = useRef<HTMLInputElement>(null);
  const video = useRef<HTMLVideoElement>(null); const stream = useRef<MediaStream|null>(null);
  const [busy,setBusy]=useState(false); const [message,setMessage]=useState("");
  const [camera,setCamera]=useState(false); const [shot,setShot]=useState(0);
  useEffect(()=>()=>{stream.current?.getTracks().forEach(t=>t.stop());},[]);
  const stopCamera=()=>{stream.current?.getTracks().forEach(t=>t.stop());stream.current=null;setCamera(false);};
  const openCamera=async()=>{try{stream.current=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"}},audio:false});setShot(0);setCamera(true);requestAnimationFrame(()=>{if(video.current&&stream.current)video.current.srcObject=stream.current;});}catch{setMessage("Não foi possível abrir a câmera. Permita o acesso ou envie fotos do aparelho.");}};
  const pick = async (files: FileList | null) => {
    if (!files?.length) return; setBusy(true); setMessage("");
    for (const file of Array.from(files).slice(0, Math.max(0,36-frames.length))) {
      const body=new FormData(); body.append("file",file);
      const res=await fetch(`/api/vehicles/${vehicleId}/360`,{method:"POST",body});
      if (!res.ok) { const data=await res.json().catch(()=>({})); setMessage(data.error ?? "Falha no envio."); break; }
    }
    setBusy(false); if(input.current) input.current.value=""; router.refresh();
  };
  const remove = async (position:number) => { setBusy(true); const res=await fetch(`/api/vehicles/${vehicleId}/360?position=${position}`,{method:"DELETE"}); setBusy(false); if(!res.ok)setMessage("Não foi possível excluir o quadro."); router.refresh(); };
  const takeShot=async()=>{if(!video.current||frames.length+shot>=36)return;const canvas=document.createElement("canvas");const scale=Math.min(1,1200/video.current.videoWidth);canvas.width=Math.round(video.current.videoWidth*scale);canvas.height=Math.round(video.current.videoHeight*scale);canvas.getContext("2d")?.drawImage(video.current,0,0,canvas.width,canvas.height);const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,"image/webp",0.78));if(!blob){setMessage("Não consegui preparar a foto.");return;}setBusy(true);const body=new FormData();body.append("file",blob,"quadro.webp");const res=await fetch(`/api/vehicles/${vehicleId}/360`,{method:"POST",body});setBusy(false);if(!res.ok){setMessage("Falha ao salvar a foto. Tente novamente.");return;}setShot(n=>n+1);router.refresh();};
  const url=(p:string)=>`${SUPABASE_URL}/storage/v1/object/public/vehicle-360/${p}`;
  return <div>
    <p className="mb-3 text-[0.875rem] text-muted">Envie de 12 a 36 fotos em sequência, girando ao redor do carro. A ordem dos arquivos define o giro.</p>
    <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={e=>void pick(e.target.files)} />
    <button disabled={busy||frames.length>=36} onClick={()=>input.current?.click()} className="inline-flex h-9 items-center rounded-full bg-primary px-4 text-sm font-medium text-primary-ink disabled:opacity-50">{busy?"Enviando…":"Adicionar fotos 360°"}</button>
    <button disabled={busy||frames.length>=36} onClick={()=>void openCamera()} className="ml-2 inline-flex h-9 items-center rounded-full border border-control px-4 text-sm text-ink disabled:opacity-50">Fotografar pelo celular</button>
    <span className="ml-3 text-small text-faint">{frames.length}/36 fotos</span>
    {camera&&<div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/90 p-4"><div className="w-full max-w-xl rounded-2xl bg-surface p-4"><div className="flex items-center justify-between"><h2 className="text-lg font-medium">Captura 360° · {shot}/36</h2><button onClick={stopCamera} className="rounded-full px-3 py-2 text-sm text-muted">Fechar</button></div><p className="my-3 text-sm text-muted">Mantenha o carro inteiro no quadro. Tire a primeira foto e avance cerca de 10° ao redor do carro antes de cada próxima foto. Faça uma volta completa, na mesma altura e distância. Prefira luz difusa, sem sol forte refletindo na pintura.</p><video ref={video} autoPlay playsInline muted className="aspect-video w-full rounded-xl bg-black object-contain"/><div className="mt-3 flex justify-between"><span className="self-center text-sm text-faint">Fotos restantes: {36-shot}</span><button disabled={busy||shot>=36} onClick={()=>void takeShot()} className="h-10 rounded-full bg-primary px-5 font-medium text-primary-ink disabled:opacity-50">{busy?"Salvando…":shot>=36?"Captura concluída":"Tirar foto"}</button></div>{shot>=36&&<button onClick={stopCamera} className="mt-3 h-9 rounded-full border border-control px-4 text-sm">Concluir captura</button>}</div></div>}
    {message&&<p role="alert" className="mt-2 text-sm text-negative">{message}</p>}
    {!!frames.length&&<ul className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6">{frames.map((f,i)=><li key={f} className="relative overflow-hidden rounded-lg bg-raised">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={url(f)} alt={`Ângulo ${i+1}`} className="aspect-square w-full object-cover"/><button disabled={busy} onClick={()=>void remove(i)} className="absolute right-1 top-1 rounded-full bg-black/80 px-2 py-1 text-xs text-white">Excluir</button></li>)}</ul>}
  </div>;
}
