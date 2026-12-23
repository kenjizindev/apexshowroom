import { Car, LayoutDashboard, MessageCircle, Nfc, Presentation, Settings, Users, type LucideIcon } from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** false = ainda não existe; aparece apagado e sem link até a fase correspondente. */
  ready: boolean;
  /** Só administradores veem este item (o banco bloqueia o funcionário de qualquer jeito). */
  adminOnly?: boolean;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

/** Ao concluir uma fase, troque `ready` para true na rota que ela entrega. */
export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Operação",
    items: [
      { label: "Painel", href: "/painel", icon: LayoutDashboard, ready: true },
      { label: "Veículos", href: "/painel/veiculos", icon: Car, ready: true },
      { label: "Etiquetas", href: "/painel/etiquetas", icon: Nfc, ready: true },
      { label: "Contatos", href: "/painel/contatos", icon: MessageCircle, ready: true },
    ],
  },
  {
    label: "Loja",
    items: [
      { label: "Equipe", href: "/painel/equipe", icon: Users, ready: true, adminOnly: true },
      { label: "Configurações", href: "/painel/configuracoes", icon: Settings, ready: true, adminOnly: true },
    ],
  },
  {
    label: "Apresentação",
    items: [{ label: "Demonstração", href: "/demo", icon: Presentation, ready: true }],
  },
];
