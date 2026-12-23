import type { Metadata } from "next";
import { DemoShowroom } from "@/components/demo/DemoShowroom";

export const metadata: Metadata = {
  title: "Demonstração do showroom",
  description: "Veja como fica a página que abre quando o cliente aproxima o celular da etiqueta do carro.",
  robots: { index: false, follow: false },
};

export default function DemoPage() {
  return <DemoShowroom />;
}
