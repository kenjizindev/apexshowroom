import type { Metadata } from "next";
import { InviteForm } from "./InviteForm";
import { CopyButton } from "@/components/ui/CopyButton";
import { changeRoleAction, removeMemberAction, revokeInvitationAction } from "../actions";
import { Panel } from "@/components/ui/Panel";
import { siteOrigin } from "@/lib/actions";
import { requireAdminContext } from "@/lib/auth/context";
import { formatDayMonth } from "@/lib/format";

export const metadata: Metadata = { title: "Equipe" };

interface MemberRow {
  user_id: string;
  role: "admin" | "staff";
  profiles: { full_name: string | null } | { full_name: string | null }[] | null;
}
interface InviteRow {
  id: string;
  email: string;
  role: "admin" | "staff";
  token: string;
  expires_at: string;
}

const ROLE_LABEL = { admin: "Administrador", staff: "Funcionário" } as const;
const smallButton =
  "h-8 max-lg:h-11 whitespace-nowrap rounded-full border border-control px-3.5 text-[0.8125rem] font-medium text-ink transition-colors duration-150 hover:bg-raised";

export default async function EquipePage({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const { erro } = await searchParams;
  const { supabase, membership, user } = await requireAdminContext();
  const orgId = membership.org.id;

  const [{ data: members }, { data: invites }] = await Promise.all([
    supabase.from("organization_members").select("user_id, role, profiles(full_name)").eq("organization_id", orgId).order("created_at", { ascending: true }),
    supabase.from("invitations").select("id, email, role, token, expires_at").eq("organization_id", orgId).is("accepted_at", null).gt("expires_at", new Date().toISOString()).order("created_at", { ascending: false }),
  ]);
  const memberRows = (members ?? []) as unknown as MemberRow[];
  const inviteRows = (invites ?? []) as InviteRow[];
  const origin = await siteOrigin();

  return (
    <div className="max-w-[56rem]">
      <h1 className="font-brand text-title font-semibold" style={{ fontStretch: "108%" }}>
        Equipe
      </h1>
      <p className="mt-1 text-muted">
        {memberRows.length} de {membership.org.user_limit} usuários no plano. O administrador gerencia tudo; o funcionário cadastra veículos, vincula etiquetas e vê os contatos.
      </p>
      {erro ? (
        <p role="alert" className="mt-4 rounded-xl bg-surface px-4 py-3 text-[0.875rem] text-negative">
          {erro}
        </p>
      ) : null}

      <div className="mt-6 flex flex-col gap-4">
        <Panel title="Membros">
          <ul>
            {memberRows.map((m, i) => {
              const profile = Array.isArray(m.profiles) ? m.profiles[0] : m.profiles;
              const self = m.user_id === user.id;
              return (
                <li key={m.user_id} className={`flex flex-wrap items-center justify-between gap-3 py-3 ${i > 0 ? "border-t border-rule" : ""}`}>
                  <div className="min-w-0">
                    <p className="truncate text-ink">
                      {profile?.full_name ?? "Sem nome"}
                      {self ? <span className="text-faint"> (você)</span> : null}
                    </p>
                    <p className="text-small text-faint">{ROLE_LABEL[m.role]}</p>
                  </div>
                  {self ? null : (
                    <div className="flex flex-wrap items-center gap-2">
                      <form action={changeRoleAction}>
                        <input type="hidden" name="user_id" value={m.user_id} />
                        <input type="hidden" name="role" value={m.role === "admin" ? "staff" : "admin"} />
                        <button type="submit" className={smallButton}>
                          {m.role === "admin" ? "Tornar funcionário" : "Tornar administrador"}
                        </button>
                      </form>
                      <form action={removeMemberAction}>
                        <input type="hidden" name="user_id" value={m.user_id} />
                        <button type="submit" className={smallButton}>
                          Remover
                        </button>
                      </form>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </Panel>

        <Panel title="Convites pendentes" meta={`${inviteRows.length}`}>
          {inviteRows.length === 0 ? (
            <p className="text-muted">Nenhum convite pendente.</p>
          ) : (
            <ul>
              {inviteRows.map((i, idx) => (
                <li key={i.id} className={`flex flex-wrap items-center justify-between gap-3 py-3 ${idx > 0 ? "border-t border-rule" : ""}`}>
                  <div className="min-w-0">
                    <p className="truncate text-ink">{i.email}</p>
                    <p className="text-small text-faint">
                      {ROLE_LABEL[i.role]}, vale até {formatDayMonth(new Date(i.expires_at))}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <CopyButton text={`${origin}/convite/${i.token}`} />
                    <form action={revokeInvitationAction}>
                      <input type="hidden" name="id" value={i.id} />
                      <button type="submit" className={smallButton}>
                        Cancelar
                      </button>
                    </form>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Convidar funcionário">
          <InviteForm />
        </Panel>
      </div>
    </div>
  );
}
