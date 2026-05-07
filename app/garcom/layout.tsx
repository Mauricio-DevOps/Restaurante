import { AreaShell } from "@/components/layout/area-shell";

export default function GarcomLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <AreaShell
      areaLabel="Painel do Garçom"
      areaDescription="Fila de atendimento, pedidos, chamados e solicitações de conta."
      accentClassName="from-sky-500 to-cyan-600"
      navItems={[
        { href: "/garcom", label: "Visão geral" },
        { href: "/login", label: "Trocar conta" },
      ]}
    >
      {children}
    </AreaShell>
  );
}

