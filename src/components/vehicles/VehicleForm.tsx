"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useActionState } from "react";
import { CheckField, Field, FormMessage, SubmitButton, TextAreaField } from "@/components/auth/form-parts";
import { FoldPanel } from "@/components/ui/FoldPanel";
import { idle, type ActionState } from "@/lib/action-state";
import {
  BRAND_SUGGESTIONS, CATEGORY_SUGGESTIONS, DRIVETRAIN_SUGGESTIONS, FUEL_SUGGESTIONS, HIDEABLE_FIELDS, TRANSMISSION_SUGGESTIONS, formatKm,
} from "@/lib/vehicles";

type Action = (prev: ActionState, formData: FormData) => Promise<ActionState>;

type CatalogItem = { id: string; name: string; yearFrom?: number | null; yearTo?: number | null; [key: string]: unknown };
type CatalogPage = { items?: CatalogItem[]; total?: number; page?: number; pageSize?: number };

async function catalogItems(url: string): Promise<CatalogItem[]> {
  const firstResponse = await fetch(url);
  if (!firstResponse.ok) throw new Error("Catálogo indisponível");
  const first = await firstResponse.json() as CatalogPage | CatalogItem[];
  if (Array.isArray(first)) return first;
  const items = first.items ?? [];
  const pageSize = first.pageSize ?? items.length;
  const pageCount = pageSize > 0 ? Math.min(100, Math.ceil((first.total ?? items.length) / pageSize)) : 1;
  if (pageCount <= 1) return items;
  const base = new URL(url, window.location.origin);
  const pages = await Promise.all(Array.from({ length: pageCount - 1 }, async (_, index) => {
    base.searchParams.set("page", String(index + 2));
    const response = await fetch(base.toString());
    if (!response.ok) throw new Error("Catálogo indisponível");
    const payload = await response.json() as CatalogPage | CatalogItem[];
    return Array.isArray(payload) ? payload : payload.items ?? [];
  }));
  return items.concat(...pages);
}

function syncVehicleField(name: string, value: unknown) {
  if (value === null || value === undefined || value === "") return;
  const field = document.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[name="${name}"]`);
  if (!field) return;
  field.value = String(value);
  field.dispatchEvent(new Event("input", { bubbles: true }));
  field.dispatchEvent(new Event("change", { bubbles: true }));
}

function VehicleLookup({ initial }: { initial: Record<string, string> }) {
  const [brands, setBrands] = useState<CatalogItem[]>([]);
  const [models, setModels] = useState<CatalogItem[]>([]);
  const [variants, setVariants] = useState<CatalogItem[]>([]);
  const [brandId, setBrandId] = useState("");
  const [modelId, setModelId] = useState("");
  const [year, setYear] = useState(initial.modelYear ?? "");
  const [status, setStatus] = useState("");
  const [busy,setBusy]=useState(false);
  const [variantsLoaded,setVariantsLoaded]=useState(false);
  const [brandSearch,setBrandSearch]=useState(initial.brand ?? "");
  const [modelSearch,setModelSearch]=useState(initial.model ?? "");
  const [variantSearch,setVariantSearch]=useState("");
  useEffect(() => {
    const brandField=document.querySelector<HTMLInputElement>('input[name="brand"]');
    const modelField=document.querySelector<HTMLInputElement>('input[name="model"]');
    const yearField=document.querySelector<HTMLInputElement>('input[name="modelYear"]');
    const onBrand=()=>setBrandSearch(brandField?.value ?? "");
    const onModel=()=>setModelSearch(modelField?.value ?? "");
    const onYear=()=>setYear((yearField?.value ?? "").replace(/\D/g,"").slice(0,4));
    brandField?.addEventListener("input",onBrand);modelField?.addEventListener("input",onModel);yearField?.addEventListener("input",onYear);
    return()=>{brandField?.removeEventListener("input",onBrand);modelField?.removeEventListener("input",onModel);yearField?.removeEventListener("input",onYear);};
  }, []);
  useEffect(() => { const timer=window.setTimeout(()=>{catalogItems(`/api/vehicle-catalog?kind=brands&search=${encodeURIComponent(brandSearch)}`).then(items=>{setBrands(items);if(brandSearch.trim()){const exact=items.find(item=>item.name.trim().toLocaleLowerCase()===brandSearch.trim().toLocaleLowerCase());setBrandId(exact?.id??"");setModelId("");}}).catch(()=>setStatus("Catálogo indisponível no momento; você pode preencher os campos manualmente."));},250);return()=>clearTimeout(timer); }, [brandSearch]);
  useEffect(() => { if(!brandId){setModels([]);setModelId("");return;} const timer=window.setTimeout(()=>{catalogItems(`/api/vehicle-catalog?kind=models&id=${encodeURIComponent(brandId)}&search=${encodeURIComponent(modelSearch)}`).then(items=>{setModels(items);if(modelSearch.trim()){const exact=items.find(item=>item.name.trim().toLocaleLowerCase()===modelSearch.trim().toLocaleLowerCase());setModelId(exact?.id??"");}}).catch(()=>setModels([]));},250);return()=>clearTimeout(timer); }, [brandId,modelSearch]);
  useEffect(() => { if(!modelId||!/^\d{4}$/.test(year)){setVariants([]);setVariantsLoaded(false);return;} setVariants([]);setVariantsLoaded(false);catalogItems(`/api/vehicle-catalog?kind=variants&id=${encodeURIComponent(modelId)}&year=${year}`).then(items=>{setVariants(items);setVariantsLoaded(true);}).catch(()=>{setVariants([]);setVariantsLoaded(true);setStatus("Não foi possível consultar o catálogo agora. Você pode preencher os campos manualmente.");}); }, [modelId,year]);
  async function applyVariant(id:string) {
    if(!id)return;setBusy(true);setStatus("");
    try {
      const res=await fetch("/api/vehicle-catalog",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id})});
      if(!res.ok)throw new Error();const data=await res.json() as Record<string,unknown>;
      const text=syncVehicleField;
      const num=(name:string,value:unknown,scale=1,decimals=0)=>{if(typeof value!=="number"||!Number.isFinite(value))return;syncVehicleField(name,(value*scale).toLocaleString("pt-BR",{maximumFractionDigits:decimals,useGrouping:false}));};
      const selectedVariant=variants.find(v=>v.id===id);
      const selectedModel=models.find(m=>m.id===modelId);
      const selectedBrand=brands.find(b=>b.id===brandId);
      text("brand",selectedBrand?.name);text("model",selectedModel?.name);text("modelYear",year);text("version",selectedVariant?.name);
      text("engine",[data.engineDisplacementCc?`${Number(data.engineDisplacementCc)/1000}L`:null,data.engineCode].filter(Boolean).join(" "));
      text("fuel",({Petrol:"Gasolina",Diesel:"Diesel",Electric:"Elétrico",PlugInHybrid:"Híbrido plug-in",Hybrid:"Híbrido",Lpg:"GLP",Hydrogen:"Hidrogênio"} as Record<string,string>)[String(data.fuelType)]);
      text("transmission",({Manual:"Manual",Automatic:"Automático",Cvt:"CVT",Dct:"Dupla embreagem",Other:"Outro"} as Record<string,string>)[String(data.gearboxType)]);
      text("drivetrain",({Fwd:"Dianteira",Rwd:"Traseira",Awd:"Integral"} as Record<string,string>)[String(data.driveType)]);
      text("category",({Sedan:"Sedã",Hatchback:"Hatch",Combi:"Perua",Suv:"SUV",Van:"Van",Minivan:"Minivan",Coupe:"Cupê",Cabriolet:"Conversível",Pickup:"Picape",Other:"Outro"} as Record<string,string>)[String(data.bodyType)]);
      num("powerHp",data.powerBhp,1.01387);num("cylinders",data.engineCylinders);num("displacementCc",data.engineDisplacementCc);num("torqueKgfm",data.torqueNm,0.101972,2);num("acceleration",data.acceleration0100Kph,1,1);
      // A ficha pode estar recolhida: abre para a pessoa conferir o que o catálogo preencheu.
      const sheet=document.querySelector('[name="engine"]')?.closest("details");if(sheet)sheet.open=true;
      const missing=[![data.powerBhp,data.powerKw].some(x=>typeof x==="number")&&"potência",typeof data.engineDisplacementCc!=="number"&&"cilindrada",typeof data.engineCylinders!=="number"&&"cilindros",!data.fuelType&&"combustível",!data.gearboxType&&"câmbio",!data.driveType&&"tração",typeof data.torqueNm!=="number"&&"torque",typeof data.acceleration0100Kph!=="number"&&"aceleração",typeof data.topSpeedKph!=="number"&&"velocidade máxima"].filter(Boolean);
      setStatus(missing.length?`Dados preenchidos. Complete ou confira: ${missing.join(", ")}.`:"Dados técnicos preenchidos; confira antes de salvar.");
    } catch {setStatus("Não foi possível carregar essa versão. Tente novamente ou preencha manualmente.");} finally {setBusy(false);}
  }
  return (
    <div className="mb-4 rounded-xl border border-rule bg-surface p-4">
      <p className="text-sm font-medium text-ink">Preencher ficha técnica</p>
      <p className="mt-1 text-small text-muted">Pesquise marca, modelo e ano no catálogo ou preencha os campos abaixo. Selecione uma versão para importar os dados disponíveis.</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div>
          <input aria-label="Pesquisar marca" className="mb-2 h-9 max-lg:h-11 w-full rounded-lg bg-rule px-3 text-sm text-ink" placeholder="Pesquisar marca…" value={brandSearch} onChange={e=>setBrandSearch(e.target.value)} />
          <select aria-label="Marca do catálogo" className="h-10 max-lg:h-11 w-full rounded-lg bg-rule px-3 text-ink" value={brandId} onChange={e=>{const selected=brands.find(b=>b.id===e.target.value);syncVehicleField("brand",selected?.name);setBrandId(e.target.value);setBrandSearch("");setModelId("");setModelSearch("");setVariants([]);setVariantsLoaded(false);}}>
            <option value="">Marca ({brands.length})</option>{brands.filter(b=>b.name.toLowerCase().includes(brandSearch.toLowerCase())).map(b=><option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </div>
        <div>
          <input aria-label="Pesquisar modelo" className="mb-2 h-9 max-lg:h-11 w-full rounded-lg bg-rule px-3 text-sm text-ink" placeholder="Pesquisar modelo…" value={modelSearch} onChange={e=>setModelSearch(e.target.value)} disabled={!brandId} />
          <select aria-label="Modelo do catálogo" className="h-10 max-lg:h-11 w-full rounded-lg bg-rule px-3 text-ink" value={modelId} onChange={e=>{const selected=models.find(m=>m.id===e.target.value);syncVehicleField("model",selected?.name);setModelId(e.target.value);setVariants([]);setVariantsLoaded(false);}} disabled={!brandId}>
            <option value="">Modelo ({models.length})</option>{models.filter(m=>m.name.toLowerCase().includes(modelSearch.toLowerCase())).map(m=><option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </div>
        <input aria-label="Ano do veículo para busca" className="h-10 max-lg:h-11 rounded-lg bg-rule px-3 text-ink" inputMode="numeric" placeholder="Ano do modelo" value={year} onChange={e=>{const next=e.target.value.replace(/\D/g,"").slice(0,4);setYear(next);syncVehicleField("modelYear",next);}} />
        <div>
          <input aria-label="Pesquisar versão" className="mb-2 h-9 max-lg:h-11 w-full rounded-lg bg-rule px-3 text-sm text-ink" placeholder="Pesquisar versão…" value={variantSearch} onChange={e=>setVariantSearch(e.target.value)} disabled={!variants.length} />
          <select aria-label="Versão encontrada" className="h-10 max-lg:h-11 w-full rounded-lg bg-rule px-3 text-ink" defaultValue="" onChange={e=>void applyVariant(e.target.value)} disabled={!variants.length||busy}>
            <option value="">{busy?"Carregando ficha…":variants.length?`Versões (${variants.length})`:variantsLoaded?"Nenhuma versão encontrada":"Versão"}</option>
            {variants.filter(v=>v.name.toLowerCase().includes(variantSearch.toLowerCase())).map(v=><option key={v.id} value={v.id}>{v.name} · {v.yearFrom??"?"}{v.yearTo?`–${v.yearTo}`:"+"}</option>)}
          </select>
        </div>
      </div>
      {variantsLoaded&&!variants.length&&<p role="status" className="mt-2 text-small text-muted">O catálogo não encontrou versões para esse modelo e ano. Você ainda pode preencher os campos abaixo manualmente.</p>}
      {status&&<p role="status" className="mt-2 text-small text-muted">{status}</p>}
    </div>
  );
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

const IDENTITY_FIELDS = ["brand", "model", "version", "color", "modelYear", "manufactureYear", "mileageKm", "fuel", "transmission", "category", "price"];
const PRESENTATION_FIELDS = ["description", "highlights", "internalNotes"];
const SPEC_FIELDS = ["engine", "drivetrain", "powerHp", "torqueKgfm", "acceleration", "cylinders", "displacementCc", "otherDetails"];

export function VehicleForm({
  action,
  initial,
  submitLabel,
  cancelHref,
  folded = false,
}: {
  action: Action;
  initial: Record<string, string>;
  submitLabel: string;
  cancelHref: string;
  /** Na edição, as seções começam recolhidas e mostram um resumo. */
  folded?: boolean;
}) {
  const [state, formAction] = useActionState(action, idle);
  const v = state.values ?? initial;
  const e = state.fieldErrors ?? {};
  const hidden = new Set((v.hidden ?? "").split(",").filter(Boolean));
  // key força o formulário a recomeçar com os valores certos depois de salvar.
  const key = state.status === "success" ? "ok" : state.status === "error" ? "err" : "init";

  const identity = [`${v.brand ?? ""} ${v.model ?? ""}`.trim(), v.version, v.modelYear, /^\d+$/.test(v.mileageKm ?? "") ? formatKm(Number(v.mileageKm)) : null, v.price && `R$ ${v.price}`].filter(Boolean).join(", ");
  const specs = [v.engine, v.powerHp && `${v.powerHp} cv`, v.torqueKgfm && `${v.torqueKgfm} kgfm`, v.acceleration && `0 a 100 em ${v.acceleration} s`, v.drivetrain && `tração ${v.drivetrain.toLowerCase()}`].filter(Boolean).join(", ");
  const highlightCount = (v.highlights ?? "").split("\n").filter((h) => h.trim()).length;
  const presentation = [v.description && "Descrição", highlightCount > 0 && `${highlightCount} ${highlightCount === 1 ? "destaque" : "destaques"}`, v.internalNotes && "observações internas"].filter(Boolean).join(", ");
  const hiddenLabels = HIDEABLE_FIELDS.filter((f) => hidden.has(f.key)).map((f) => f.label).join(", ");
  const hasError = (fields: string[]) => fields.some((f) => e[f]);

  return (
    <form key={key} action={formAction} noValidate className="flex flex-col gap-4">
      <Datalist id="brands" items={BRAND_SUGGESTIONS} />
      <Datalist id="fuels" items={FUEL_SUGGESTIONS} />
      <Datalist id="transmissions" items={TRANSMISSION_SUGGESTIONS} />
      <Datalist id="categories" items={CATEGORY_SUGGESTIONS} />
      <Datalist id="drivetrains" items={DRIVETRAIN_SUGGESTIONS} />

      <FormMessage state={state} />

      <FoldPanel title="Identificação" summary={identity} meta="Só marca, modelo e ano do modelo são obrigatórios" open={!folded || hasError(IDENTITY_FIELDS)}>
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
      </FoldPanel>

      <FoldPanel title="Ficha técnica" summary={specs || (SPEC_FIELDS.some((f) => v[f]) ? "Preenchida" : "Ainda não preenchida")} meta="Deixe em branco o que não souber: nada é preenchido sozinho" open={!folded || hasError(SPEC_FIELDS)}>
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
      </FoldPanel>

      <FoldPanel title="Apresentação" summary={presentation || "Ainda não preenchida"} meta="Descrição, destaques e observações da equipe" open={!folded || hasError(PRESENTATION_FIELDS)}>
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
      </FoldPanel>

      <FoldPanel title="Dados a esconder na página pública" summary={hiddenLabels ? `Escondidos: ${hiddenLabels}` : "Nada escondido"} meta="Marque o que a loja prefere não mostrar" open={!folded}>
        <div className="grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
          {HIDEABLE_FIELDS.map((f) => (
            <CheckField key={f.key} label={f.label} name="hidden" value={f.key} defaultChecked={hidden.has(f.key)} />
          ))}
        </div>
      </FoldPanel>

      <div className="sticky bottom-0 z-10 -mx-4 flex items-center justify-end gap-3 border-t border-rule bg-ground px-4 py-3 lg:-mx-7 lg:px-7">
        <Link href={cancelHref} className="inline-flex h-9 max-lg:h-11 items-center rounded-full px-4 text-[0.8125rem] text-muted transition-colors duration-150 hover:text-white">
          Voltar
        </Link>
        <div className="w-44">
          <SubmitButton pending="Salvando…">{submitLabel}</SubmitButton>
        </div>
      </div>
    </form>
  );
}
