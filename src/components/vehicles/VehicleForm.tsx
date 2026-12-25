"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useActionState } from "react";
import { CheckField, Field, FormMessage, SubmitButton, TextAreaField } from "@/components/auth/form-parts";
import { Panel } from "@/components/ui/Panel";
import { idle, type ActionState } from "@/lib/action-state";
import {
  BRAND_SUGGESTIONS, CATEGORY_SUGGESTIONS, DRIVETRAIN_SUGGESTIONS, FUEL_SUGGESTIONS, HIDEABLE_FIELDS, TRANSMISSION_SUGGESTIONS,
} from "@/lib/vehicles";

type Action = (prev: ActionState, formData: FormData) => Promise<ActionState>;

type CatalogItem = { id: string; name: string; yearFrom?: number | null; yearTo?: number | null; [key: string]: unknown };

function VehicleLookup({ initial }: { initial: Record<string, string> }) {
  const [brands, setBrands] = useState<CatalogItem[]>([]);
  const [models, setModels] = useState<CatalogItem[]>([]);
  const [variants, setVariants] = useState<CatalogItem[]>([]);
  const [brandId, setBrandId] = useState("");
  const [modelId, setModelId] = useState("");
  const [year, setYear] = useState("");
  const [status, setStatus] = useState("");
  const [busy,setBusy]=useState(false);
  useEffect(() => { fetch("/api/vehicle-catalog?kind=brands").then(r=>r.ok?r.json():[]).then(setBrands).catch(()=>setStatus("Catálogo indisponível no momento; você pode preencher os campos manualmente.")); }, []);
  useEffect(() => { if(!brandId){setModels([]);setModelId("");return;} fetch(`/api/vehicle-catalog?kind=models&id=${encodeURIComponent(brandId)}`).then(r=>r.ok?r.json():[]).then(setModels).catch(()=>setModels([])); }, [brandId]);
  useEffect(() => { if(!modelId||!/^\\d{4}$/.test(year)){setVariants([]);return;} fetch(`/api/vehicle-catalog?kind=variants&id=${encodeURIComponent(modelId)}&year=${year}`).then(r=>r.ok?r.json():[]).then(setVariants).catch(()=>setVariants([])); }, [modelId,year]);
  async function applyVariant(id:string) {
    if(!id)return;setBusy(true);setStatus("");
    try {
      const res=await fetch("/api/vehicle-catalog",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id})});
      if(!res.ok)throw new Error();const data=await res.json() as Record<string,unknown>;
      const text=(name:string,value:unknown)=>{const el=document.querySelector<HTMLInputElement>(`input[name="${name}"]`);if(el&&value!==null&&value!==undefined&&value!=="")el.value=String(value);};
      const num=(name:string,value:unknown,scale=1,decimals=0)=>{if(typeof value!=="number"||!Number.isFinite(value))return;const el=document.querySelector<HTMLInputElement>(`input[name="${name}"]`);if(el)el.value=(value*scale).toLocaleString("pt-BR",{maximumFractionDigits:decimals,useGrouping:false});};
      text("version",variants.find(v=>v.id===id)?.name);text("engine",[data.engineDisplacementCc?`${Number(data.engineDisplacementCc)/1000}L`:null,data.engineCode].filter(Boolean).join(" "));
      text("fuel",({Petrol:"Gasolina",Diesel:"Diesel",Electric:"Elétrico",PlugInHybrid:"Híbrido plug-in",Hybrid:"Híbrido",Lpg:"GLP",Hydrogen:"Hidrogênio"} as Record<string,string>)[String(data.fuelType)]);
      text("transmission",({Manual:"Manual",Automatic:"Automático",Cvt:"CVT",Dct:"Dupla embreagem",Other:"Outro"} as Record<string,string>)[String(data.gearboxType)]);
      text("drivetrain",({Fwd:"Dianteira",Rwd:"Traseira",Awd:"Integral"} as Record<string,string>)[String(data.driveType)]);
      text("category",({Sedan:"Sedã",Hatchback:"Hatch",Combi:"Perua",Suv:"SUV",Van:"Van",Minivan:"Minivan",Coupe:"Cupê",Cabriolet:"Conversível",Pickup:"Picape",Other:"Outro"} as Record<string,string>)[String(data.bodyType)]);
      num("powerHp",data.powerBhp,1.01387);num("cylinders",data.engineCylinders);num("displacementCc",data.engineDisplacementCc);num("torqueKgfm",data.torqueNm,0.101972,2);num("acceleration",data.acceleration0100Kph,1,1);
      const missing=[![data.powerBhp,data.powerKw].some(x=>typeof x==="number")&&"potência",typeof data.engineDisplacementCc!=="number"&&"cilindrada",typeof data.engineCylinders!=="number"&&"cilindros",!data.fuelType&&"combustível",!data.gearboxType&&"câmbio",!data.driveType&&"tração",typeof data.torqueNm!=="number"&&"torque",typeof data.acceleration0100Kph!=="number"&&"aceleração",typeof data.topSpeedKph!=="number"&&"velocidade máxima"].filter(Boolean);
      setStatus(missing.length?`Dados preenchidos. Complete ou confira: ${missing.join(", ")}.`:"Dados técnicos preenchidos; confira antes de salvar.");
    } catch {setStatus("Não foi possível carregar essa versão. Tente novamente ou preencha manualmente.");} finally {setBusy(false);}
  }
  return <div className="mb-4 rounded-xl border border-rule bg-surface p-4"><p className="text-sm font-medium text-ink">Preencher ficha técnica</p><p className="mt-1 text-small text-muted">Escolha marca, modelo e ano; selecione a versão para importar os dados disponíveis. Confira as informações antes de salvar.</p><div className="mt-3 grid gap-3 sm:grid-cols-4"><select aria-label="Marca do catálogo" className="h-10 rounded-lg bg-rule px-3 text-ink" value={brandId} onChange={e=>{setBrandId(e.target.value);setModelId("");setVariants([]);}}><option value="">Marca</option>{brands.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select><select aria-label="Modelo do catálogo" className="h-10 rounded-lg bg-rule px-3 text-ink" value={modelId} onChange={e=>{setModelId(e.target.value);setVariants([]);}}><option value="">Modelo</option>{models.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select><input aria-label="Ano do veículo para busca" className="h-10 rounded-lg bg-rule px-3 text-ink" inputMode="numeric" placeholder="Ano" value={year} onChange={e=>setYear(e.target.value.replace(/\\D/g,"").slice(0,4))}/><select aria-label="Versão encontrada" className="h-10 rounded-lg bg-rule px-3 text-ink" defaultValue="" onChange={e=>void applyVariant(e.target.value)} disabled={!variants.length||busy}><option value="">{busy?"Carregando ficha…":variants.length?"Escolha a versão":"Versões aparecerão aqui"}</option>{variants.map(v=><option key={v.id} value={v.id}>{v.name} · {v.yearFrom??"?"}{v.yearTo?`–${v.yearTo}`:"+"}</option>)}</select></div>{status&&<p role="status" className="mt-2 text-small text-muted">{status}</p>}</div>;
}

function Datalist({ id, items }: { id: string; items: string[] }) {
  return (
    <datalist id={id}>
      {items.map((i) => (
        <option key={i} value={i} />
      ))}
    </datalist>
  );
}

export function VehicleForm({
  action,
  initial,
  submitLabel,
  cancelHref,
}: {
  action: Action;
  initial: Record<string, string>;
  submitLabel: string;
  cancelHref: string;
}) {
  const [state, formAction] = useActionState(action, idle);
  const v = state.values ?? initial;
  const e = state.fieldErrors ?? {};
  const hidden = new Set((v.hidden ?? "").split(",").filter(Boolean));
  // key força o formulário a recomeçar com os valores certos depois de salvar.
  const key = state.status === "success" ? "ok" : state.status === "error" ? "err" : "init";

  return (
    <form key={key} action={formAction} noValidate className="flex flex-col gap-4">
      <Datalist id="brands" items={BRAND_SUGGESTIONS} />
      <Datalist id="fuels" items={FUEL_SUGGESTIONS} />
      <Datalist id="transmissions" items={TRANSMISSION_SUGGESTIONS} />
      <Datalist id="categories" items={CATEGORY_SUGGESTIONS} />
      <Datalist id="drivetrains" items={DRIVETRAIN_SUGGESTIONS} />

      <FormMessage state={state} />

      <Panel title="Identificação" meta="Só marca, modelo e ano do modelo são obrigatórios">
        <VehicleLookup initial={v} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Marca" name="brand" list="brands" defaultValue={v.brand} error={e.brand} autoComplete="off" required />
          <Field label="Modelo" name="model" defaultValue={v.model} error={e.model} required />
          <Field label="Versão" name="version" defaultValue={v.version} error={e.version} />
          <Field label="Cor" name="color" defaultValue={v.color} error={e.color} />
          <Field label="Ano do modelo" name="modelYear" inputMode="numeric" defaultValue={v.modelYear} error={e.modelYear} required />
          <Field label="Ano de fabricação" name="manufactureYear" inputMode="numeric" defaultValue={v.manufactureYear} error={e.manufactureYear} />
          <Field label="Quilometragem (km)" name="mileageKm" inputMode="numeric" defaultValue={v.mileageKm} error={e.mileageKm} />
          <Field label="Combustível" name="fuel" list="fuels" defaultValue={v.fuel} error={e.fuel} autoComplete="off" />
          <Field label="Câmbio" name="transmission" list="transmissions" defaultValue={v.transmission} error={e.transmission} autoComplete="off" />
          <Field label="Categoria" name="category" list="categories" defaultValue={v.category} error={e.category} autoComplete="off" />
          <Field label="Preço (R$)" name="price" inputMode="decimal" defaultValue={v.price} error={e.price} placeholder="489.900,00" />
          <div className="flex items-end">
            <CheckField label="Mostrar o preço na página pública" name="showPrice" defaultChecked={v.showPrice === "on"} />
          </div>
        </div>
      </Panel>

      <Panel title="Ficha técnica" meta="Deixe em branco o que não souber: nada é preenchido sozinho">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Motorização" name="engine" defaultValue={v.engine} error={e.engine} placeholder="Ex.: 3.0 biturbo" />
          <Field label="Tração" name="drivetrain" list="drivetrains" defaultValue={v.drivetrain} error={e.drivetrain} autoComplete="off" />
          <Field label="Potência (cv)" name="powerHp" inputMode="numeric" defaultValue={v.powerHp} error={e.powerHp} />
          <Field label="Torque (kgfm)" name="torqueKgfm" inputMode="decimal" defaultValue={v.torqueKgfm} error={e.torqueKgfm} />
          <Field label="0 a 100 km/h (segundos)" name="acceleration" inputMode="decimal" defaultValue={v.acceleration} error={e.acceleration} placeholder="3,8" />
          <Field label="Cilindros" name="cylinders" inputMode="numeric" defaultValue={v.cylinders} error={e.cylinders} />
          <Field label="Cilindrada (cc)" name="displacementCc" inputMode="numeric" defaultValue={v.displacementCc} error={e.displacementCc} />
        </div>
        <div className="mt-4">
          <TextAreaField label="Outros detalhes" name="otherDetails" rows={3} defaultValue={v.otherDetails} error={e.otherDetails} />
        </div>
      </Panel>

      <Panel title="Apresentação">
        <div className="flex flex-col gap-4">
          <TextAreaField label="Descrição" name="description" rows={5} defaultValue={v.description} error={e.description} />
          <TextAreaField
            label="Destaques"
            name="highlights"
            rows={4}
            defaultValue={v.highlights}
            error={e.highlights}
            hint="Um por linha, até 12. Ex.: Único dono, Pacote esportivo."
          />
          <TextAreaField
            label="Observações internas"
            name="internalNotes"
            rows={3}
            defaultValue={v.internalNotes}
            error={e.internalNotes}
            hint="Só a equipe vê. Não aparecem na página pública."
          />
        </div>
      </Panel>

      <Panel title="Dados a esconder na página pública" meta="Marque o que a loja prefere não mostrar">
        <div className="grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
          {HIDEABLE_FIELDS.map((f) => (
            <CheckField key={f.key} label={f.label} name="hidden" value={f.key} defaultChecked={hidden.has(f.key)} />
          ))}
        </div>
      </Panel>

      <div className="sticky bottom-0 z-10 -mx-4 flex items-center justify-end gap-3 border-t border-rule bg-ground px-4 py-3 lg:-mx-7 lg:px-7">
        <Link href={cancelHref} className="inline-flex h-9 items-center rounded-full px-4 text-[0.8125rem] text-muted transition-colors duration-150 hover:text-white">
          Voltar
        </Link>
        <div className="w-44">
          <SubmitButton pending="Salvando…">{submitLabel}</SubmitButton>
        </div>
      </div>
    </form>
  );
}
