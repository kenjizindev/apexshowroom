"use client";

import { createElement, useEffect, useRef, useState } from "react";
import Script from "next/script";
import { SUPABASE_URL } from "@/lib/env";

function Turntable({ title, color, inside=false }: { title:string; color:string; inside?:boolean }) {
  const [angle,setAngle]=useState(-18); const [dragging,setDragging]=useState(false);
  const drag=useRef<{x:number;angle:number}|null>(null);
  useEffect(()=>{if(dragging)return;const timer=window.setInterval(()=>setAngle(a=>(a+0.22)%360),32);return()=>window.clearInterval(timer);},[dragging]);
  return <div className="relative grid aspect-[4/3] place-items-center overflow-hidden rounded-2xl bg-[radial-gradient(ellipse_at_50%_72%,#292929_0%,#101010_45%,#080808_80%)] sm:aspect-[16/9]"
    onPointerDown={e=>{drag.current={x:e.clientX,angle};setDragging(true);e.currentTarget.setPointerCapture(e.pointerId);}}
    onPointerMove={e=>{if(drag.current)setAngle((drag.current.angle+(e.clientX-drag.current.x)*0.45+360)%360);}}
    onPointerUp={()=>{drag.current=null;setDragging(false);}} onPointerCancel={()=>{drag.current=null;setDragging(false);}}>
    <div className="absolute bottom-[20%] h-3 w-[68%] rounded-full bg-black/70 blur-xl" />
    <div className="relative w-[88%] max-w-3xl transition-transform duration-75 ease-linear" style={{transform:`perspective(1000px) rotateX(${inside?-7:5}deg) rotateY(${angle}deg)`,transformStyle:"preserve-3d"}}>
      {inside ? <svg viewBox="0 0 900 420" role="img" aria-label={`${title}, interior ilustrativo`} className="w-full overflow-visible drop-shadow-[0_30px_28px_rgba(0,0,0,.75)]">
        <defs><linearGradient id="dash" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#505052"/><stop offset="1" stopColor="#111"/></linearGradient><linearGradient id="seat" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#555"/><stop offset="1" stopColor="#171717"/></linearGradient></defs>
        <ellipse cx="450" cy="362" rx="355" ry="24" fill="#000" opacity=".6"/>
        {/* Cabine aberta em corte: painel, console, bancos e volante */}
        <path d="M105 300 180 150q24-45 83-57h370q60 12 87 57l75 150-86 38H192z" fill="#19191a" stroke="#777" strokeWidth="5"/>
        <path d="M190 164q14-35 63-45h394q48 10 65 45l47 99H143z" fill="#101820" stroke="#81878a" strokeWidth="4"/>
        <path d="M450 121v143" stroke="#777" strokeWidth="6"/><path d="M138 263q206 30 312 21 134 10 307-21v42q-155 45-307 36-164 9-312-36z" fill="url(#dash)" stroke="#777" strokeWidth="4"/>
        {/* Volante */}<circle cx="270" cy="254" r="43" fill="none" stroke="#aaa" strokeWidth="11"/><circle cx="270" cy="254" r="13" fill="#666"/><path d="m270 267-25 25m25-25 24 25" stroke="#aaa" strokeWidth="7"/>
        {/* Bancos dianteiros */}<path d="M365 245q7-37 43-37h36q33 0 39 37l22 103H350z" fill="url(#seat)" stroke="#777" strokeWidth="4"/><path d="M555 245q7-37 43-37h36q33 0 39 37l22 103H540z" fill="url(#seat)" stroke="#777" strokeWidth="4"/><path d="M402 215v70m190-70v70" stroke="#aaa" strokeOpacity=".35" strokeWidth="3"/>
        {/* Console e tela */}<path d="m460 274 74-14 35 77-93 14z" fill="#222" stroke="#777" strokeWidth="3"/><rect x="471" y="276" width="57" height="29" rx="5" fill={color}/><path d="m505 314 27-5 19 36-43 7z" fill="#0a0a0b" stroke="#777" strokeWidth="2"/>
        <path d="M128 303 90 327l64 17 39-31m534-31 52 33-66 22-34-21" fill="#111" stroke="#555" strokeWidth="4"/>
      </svg> : <svg viewBox="0 0 900 420" role="img" aria-label={`${title}, exterior ilustrativo`} className="w-full overflow-visible drop-shadow-[0_35px_30px_rgba(0,0,0,.7)]">
        <defs><linearGradient id="modelPaint" x1="0" y1="0" x2="0.7" y2="1"><stop stopColor="#fff" stopOpacity=".85"/><stop offset=".2" stopColor={color}/><stop offset=".68" stopColor={color}/><stop offset="1" stopColor="#050505"/></linearGradient><linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#b5c4d1" stopOpacity=".8"/><stop offset=".25" stopColor="#222a31"/><stop offset="1" stopColor="#050607"/></linearGradient></defs>
        <ellipse cx="455" cy="355" rx="370" ry="24" fill="#000" opacity=".55"/>
        {[260,665].map(x=><g key={x}><ellipse cx={x} cy="316" rx="70" ry="78" fill="#080808"/><ellipse cx={x} cy="316" rx="47" ry="55" fill="#343436" stroke="#777" strokeWidth="5"/><ellipse cx={x} cy="316" rx="14" ry="17" fill="#aaa"/>{[0,45,90,135].map(a=><path key={a} d="M260 267v98" stroke="#777" strokeWidth="5" transform={`rotate(${a} ${x} 316)`}/>)}</g>)}
        <path d="M95 283 120 245l104-23 111-91q38-38 108-43l130 7q60 6 103 49l71 63 95 23q32 9 37 43l-10 37-56 14h-66a82 82 0 0 0-164 0H342a82 82 0 0 0-164 0l-72-14z" fill="url(#modelPaint)" stroke="#f2f2f2" strokeOpacity=".28" strokeWidth="4"/>
        <path d="m261 217 88-74q31-30 94-34l107 6q43 4 77 39l53 62z" fill="url(#glass)" stroke="#aaa" strokeOpacity=".45" strokeWidth="4"/><path d="m445 111-12 104m116-96 21 96" stroke="#9da5aa" strokeOpacity=".4" strokeWidth="5"/><path d="M105 246 208 227l25 28-142 15z" fill="#e9ecef" opacity=".85"/><path d="m795 252 75 18-8 22-71-10z" fill="#ed3434"/><path d="M362 253h190" stroke="#fff" strokeOpacity=".3" strokeWidth="3"/>
      </svg>}
    </div>
    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-black/65 px-4 py-2 text-xs text-white">{dragging?"Arraste para girar":"Giro automático · arraste para explorar"}</div>
    <span className="absolute right-4 top-4 rounded-full border border-white/15 bg-black/40 px-3 py-1 text-[11px] uppercase tracking-widest text-white/70">3D provisório</span>
  </div>;
}

function ModelAsset({path,title,watermark}:{path:string;title:string;watermark:string}) {
  const viewerRef=useRef<HTMLElement|null>(null);
  useEffect(()=>{
    const viewer=viewerRef.current as (HTMLElement & {cameraOrbit:string})|null;
    if(!viewer)return;
    const desktop=window.matchMedia("(min-width: 1024px)");
    const updateOrbit=()=>{viewer.cameraOrbit=desktop.matches?"25deg 72deg 112%":"25deg 72deg 95%";};
    updateOrbit();desktop.addEventListener("change",updateOrbit);
    return()=>desktop.removeEventListener("change",updateOrbit);
  },[]);
  const src=/^(https?:|blob:|data:)/i.test(path)?path:`${SUPABASE_URL}/storage/v1/object/public/vehicle-models/${path}`;
  const element=createElement("model-viewer",{ref:viewerRef,src,alt:title,"camera-controls":"","auto-rotate":"","rotation-per-second":"8deg","interpolation-decay":"20","touch-action":"pan-y","shadow-intensity":"0.65","exposure":"1.15","tone-mapping":"aces","environment-image":"neutral","interaction-prompt":"none","camera-orbit":"25deg 72deg 95%","field-of-view":"32deg","loading":"eager",style:{width:"100%",height:"100%",background:"transparent",position:"relative",zIndex:1}});
  return <div className="relative h-[clamp(25rem,68vw,52rem)] w-full overflow-hidden bg-black"><span aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 grid place-items-center overflow-hidden px-5 text-center font-brand text-[clamp(3rem,9vw,9rem)] font-light leading-[.95] tracking-[.045em] text-white/[.065] [text-wrap:balance]">{watermark}</span>{element}</div>;
}

function keepFullRenderResolution() {
  const ModelViewer = customElements.get("model-viewer") as
    | (CustomElementConstructor & { minimumRenderScale: number })
    | undefined;
  // Keep near-native render resolution during interaction while retaining a small GPU margin.
  if (ModelViewer) ModelViewer.minimumRenderScale = 0.85;
}

export function CarModelViewer({ title, color, models, showPlaceholder=false }: { title:string; color:string; models?:{exterior:string|null;interior:string|null}|null; showPlaceholder?:boolean }) {
  const exterior=models?.exterior??null; const interior=models?.interior??null;
  if(!exterior&&!interior&&!showPlaceholder)return null;
  return <section className={`mx-auto max-w-[110rem] px-6 lg:px-12 ${showPlaceholder?"grid gap-5 lg:grid-cols-2":"space-y-12"}`}>
    {exterior||interior?<Script src="https://unpkg.com/@google/model-viewer/dist/model-viewer.min.js" type="module" strategy="afterInteractive" onReady={keepFullRenderResolution} />:null}
    {exterior||showPlaceholder?<div className={showPlaceholder?"rounded-2xl border border-white/[.09] bg-white/[.025] p-4 sm:p-5":""}><div className="mb-4 flex items-end justify-end gap-3">{showPlaceholder?<span className="text-[9px] uppercase tracking-[.2em] text-[#c6ad7d]">360° · demo</span>:null}</div>{exterior?<ModelAsset path={exterior} title={`${title}, vista externa`} watermark={title}/>:<Turntable title={title} color={color}/>}</div>:null}
    {interior?<div><ModelAsset path={interior} title={`${title}, vista interna`} watermark={title}/></div>:null}
  </section>;
}
