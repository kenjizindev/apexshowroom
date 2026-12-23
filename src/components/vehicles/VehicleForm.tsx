"use client";

import Link from "next/link";
import { useActionState } from "react";
import { CheckField, Field, FormMessage, SubmitButton, TextAreaField } from "@/components/auth/form-parts";
import { Panel } from "@/components/ui/Panel";
import { idle, type ActionState } from "@/lib/action-state";
import {
  BRAND_SUGGESTIONS, CATEGORY_SUGGESTIONS, DRIVETRAIN_SUGGESTIONS, FUEL_SUGGESTIONS, HIDEABLE_FIELDS, TRANSMISSION_SUGGESTIONS,
} from "@/lib/vehicles";

type Action = (prev: ActionState, formData: FormData) => Promise<ActionState>;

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
