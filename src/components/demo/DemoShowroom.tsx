"use client";

import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight, BadgeCheck, Gauge, ShieldCheck, Sparkles, Upload, X, Zap } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Wordmark } from "@/components/ui/Wordmark";
import { CarModelViewer } from "@/components/showroom/CarModelViewer";
const DEMO_COLOR = "#c6ad7d";

function DemoModelUpload({label,fileName,onPick,onRemove}:{label:string;fileName:string|null;onPick:(file:File|undefined)=>void;onRemove:()=>void}) {
  const input=useRef<HTMLInputElement>(null);
  return <div className="flex flex-wrap items-center gap-2">
    <input ref={input} type="file" accept=".glb,model/gltf-binary" className="sr-only" aria-label={`Selecionar modelo ${label}`} onChange={event=>{onPick(event.currentTarget.files?.[0]);event.currentTarget.value="";}} />
    <span className="mr-1 text-[9px] uppercase tracking-[.18em] text-white/45">{label}</span>
    <button type="button" onClick={()=>input.current?.click()} className="inline-flex h-9 items-center gap-2 border border-white/15 px-3 text-[10px] text-white/75 transition hover:border-[#c6ad7d]/70 hover:text-white"><Upload size={13}/>{fileName?"Trocar GLB":"Escolher GLB"}</button>
    {fileName?<><span className="max-w-40 truncate text-[10px] text-[#c6ad7d]">{fileName}</span><button type="button" onClick={onRemove} aria-label={`Remover modelo ${label}`} className="grid size-8 place-items-center text-white/50 hover:text-white"><X size={14}/></button></>:null}
  </div>;
}

const SPECS=[["Potência","620","cv"],["0 a 100 km/h","3,2","s"],["Torque","76,5","kgfm"]] as const;
const DETAILS=[["Motor","V8 biturbo"],["Transmissão","Dupla embreagem"],["Tração","Integral"],["Ano modelo","2025"]] as const;

export function DemoShowroom() {
  const [model,setModel]=useState<string|null>(null);
  const [fileName,setFileName]=useState<string|null>(null);
  const [modelError,setModelError]=useState<string|null>(null);
  useEffect(()=>()=>{if(model?.startsWith("blob:"))URL.revokeObjectURL(model);},[model]);

  async function chooseModel(file?:File) {
    if(!file)return;
    if(file.size>30*1024*1024){setModelError("O GLB precisa ter até 30 MB.");return;}
    if(!file.name.toLowerCase().endsWith(".glb")){setModelError("Selecione um arquivo .glb.");return;}
    const signature=new Uint8Array(await file.slice(0,4).arrayBuffer());
    if(signature[0]!==0x67||signature[1]!==0x6c||signature[2]!==0x54||signature[3]!==0x46){setModelError("Este arquivo não parece ser um modelo GLB válido.");return;}
    const url=URL.createObjectURL(file);
    setModel(url);
    setFileName(file.name);
    setModelError(null);
  }

  function removeModel() {setModel(null);setFileName(null);}
  return <main className="min-h-svh overflow-hidden bg-[#070808] font-sans text-white selection:bg-[#c6ad7d]/35">
    <div className="pointer-events-none fixed inset-0 opacity-[.14]" style={{backgroundImage:"linear-gradient(rgba(255,255,255,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.035) 1px,transparent 1px)",backgroundSize:"72px 72px",maskImage:"linear-gradient(to bottom,black,transparent 78%)"}}/>
    <header className="relative z-10 border-b border-white/[.07]">
      <div className="mx-auto flex h-[76px] max-w-[100rem] items-center justify-between px-6 lg:px-12"><Wordmark/><div className="flex items-center gap-6"><span className="hidden items-center gap-2 text-[10px] uppercase tracking-[.24em] text-white/40 md:flex"><span className="size-1.5 rounded-full bg-[#c6ad7d]"/>Digital showroom · NFC</span><Link href="/painel" className="group inline-flex h-10 items-center gap-2 border border-white/15 px-4 text-[11px] uppercase tracking-[.12em] text-white/75 transition hover:border-[#c6ad7d]/70 hover:text-white">Acessar plataforma <ArrowUpRight size={14} className="text-[#c6ad7d] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"/></Link></div></div>
    </header>

    <section className="relative mx-auto max-w-[100rem] px-6 pb-16 pt-16 lg:px-12 lg:pb-20 lg:pt-24">
      <div className="pointer-events-none absolute -right-40 -top-20 size-[42rem] rounded-full bg-[#92784a]/[.09] blur-[110px]"/>
      <div className="relative grid items-end gap-10 lg:grid-cols-[1.1fr_.9fr] lg:gap-20">
        <div><p className="mb-7 flex items-center gap-3 text-[10px] uppercase tracking-[.32em] text-[#cfb783]"><span className="h-px w-9 bg-[#cfb783]"/>A experiência começa no toque</p><h1 className="max-w-4xl font-brand text-[clamp(3.35rem,8.3vw,8.2rem)] font-light leading-[.86] tracking-[-.065em]">O extraordinário<br/><span className="text-[#cfb783]">em todos os ângulos.</span></h1></div>
        <div className="max-w-[28rem] pb-1 lg:justify-self-end"><p className="text-base leading-7 text-white/60">Uma apresentação digital à altura dos veículos que sua loja escolhe oferecer.</p><div className="mt-7 flex flex-wrap items-center gap-5"><Link href="/painel" className="group inline-flex h-12 items-center gap-4 bg-[#c6ad7d] px-5 text-[11px] font-semibold uppercase tracking-[.12em] text-[#111] transition hover:bg-[#ddc99b]">Conhecer a plataforma <ArrowRight size={15} className="transition-transform group-hover:translate-x-1"/></Link><span className="flex items-center gap-2 text-[11px] text-white/40"><ShieldCheck size={15} className="text-[#c6ad7d]"/> Sem instalar aplicativo</span></div></div>
      </div>
      <a href="#vehicle" className="mt-16 inline-flex items-center gap-3 text-[9px] uppercase tracking-[.28em] text-white/35 transition hover:text-white/70"><span className="grid size-8 place-items-center rounded-full border border-white/15"><ArrowDown size={12}/></span> Explore o veículo</a>
    </section>

    <section id="vehicle" className="relative border-y border-white/[.08] bg-gradient-to-b from-[#101111] to-[#0a0b0b] py-10 lg:py-14">
      <div className="mx-auto max-w-[100rem] px-6 lg:px-12">
        <div className="mb-9 grid gap-8 border-b border-white/[.08] pb-8 lg:grid-cols-[1fr_auto] lg:items-end">
          <div><div className="mb-3 flex items-center gap-2 text-[9px] uppercase tracking-[.28em] text-[#cfb783]"><BadgeCheck size={13}/> Seleção Apex · edição especial</div><h2 className="font-brand text-4xl font-light tracking-[-.045em] sm:text-6xl">Apex GT <span className="text-white/35">/ 2025</span></h2><p className="mt-2 text-xs tracking-[.08em] text-white/42">Coupé de alta performance · 1.240 km</p></div>
          <div className="flex flex-col gap-3 lg:min-w-[24rem]"><DemoModelUpload label="Modelo externo" fileName={fileName} onPick={file=>void chooseModel(file)} onRemove={removeModel}/>{modelError?<p role="alert" className="text-xs text-red-300">{modelError}</p>:<p className="text-[9px] text-white/35">GLB até 30 MB · prévia neste navegador</p>}</div>
        </div>
        <CarModelViewer title="Apex GT 2025" color={DEMO_COLOR} models={{exterior:model,interior:null}} showPlaceholder/>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/[.08] pt-5"><p className="text-[10px] uppercase tracking-[.16em] text-white/40">Giro automático · arraste para explorar</p><p className="text-[9px] uppercase tracking-[.22em] text-[#cfb783]/70">Modelo ilustrativo de demonstração</p></div>
      </div>
    </section>

    <section className="relative mx-auto max-w-[100rem] px-6 py-16 lg:px-12 lg:py-24">
      <div className="grid gap-10 lg:grid-cols-[.75fr_1.25fr] lg:gap-20"><div><p className="flex items-center gap-2 text-[9px] uppercase tracking-[.28em] text-[#cfb783]"><Sparkles size={13}/> Engenharia em destaque</p><h2 className="mt-5 max-w-md font-brand text-4xl font-light leading-[1.04] tracking-[-.045em] sm:text-5xl">Cada informação no seu lugar.</h2><p className="mt-5 max-w-sm text-sm leading-6 text-white/46">A ficha técnica acompanha a experiência: objetiva, elegante e disponível no mesmo instante.</p></div>
        <div className="grid grid-cols-3 border-y border-white/[.1]">{SPECS.map(([label,value,unit],i)=><div key={label} className={`py-6 sm:py-8 ${i>0?"border-l border-white/[.1] pl-4 sm:pl-8":""}`}><div className="flex items-start gap-1 font-brand text-4xl font-light tracking-[-.04em] text-white sm:text-6xl">{value}<span className="mt-1 text-xs text-[#cfb783] sm:mt-2 sm:text-sm">{unit}</span></div><p className="mt-3 text-[8px] uppercase tracking-[.18em] text-white/38 sm:text-[10px]">{label}</p></div>)}</div>
      </div>
      <dl className="mt-12 grid grid-cols-2 gap-px border border-white/[.08] bg-white/[.08] sm:grid-cols-4">{DETAILS.map(([label,value])=><div key={label} className="bg-[#0a0b0b] px-4 py-5 sm:px-6"><dt className="text-[8px] uppercase tracking-[.2em] text-white/35 sm:text-[9px]">{label}</dt><dd className="mt-2 font-brand text-base font-light text-white/85 sm:text-lg">{value}</dd></div>)}</dl>
    </section>

    <footer className="border-t border-white/[.08] bg-[#0b0c0c]"><div className="mx-auto flex max-w-[100rem] flex-wrap items-center justify-between gap-6 px-6 py-8 lg:px-12"><div className="flex items-center gap-4"><span className="grid size-9 place-items-center border border-[#c6ad7d]/35 text-[#cfb783]"><Gauge size={16}/></span><div><p className="text-[9px] uppercase tracking-[.24em] text-[#cfb783]">Apex Showroom</p><p className="mt-1 text-[10px] text-white/38">A experiência premium começa no primeiro toque.</p></div></div><Link href="/painel" className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[.16em] text-white/65 transition hover:text-white">Conhecer a plataforma <Zap size={13} className="text-[#cfb783]"/></Link></div></footer>
  </main>;
}
