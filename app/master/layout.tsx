import { AreaShell } from "@/components/layout/area-shell";

export default function MasterLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <AreaShell
      areaLabel="Painel Master"
      areaDescription="Gestão global de restaurantes, usuários e permissões."
      accentClassName="from-emerald-500 to-teal-600"
      navItems={[
        { href: "/master", label: "Visão geral" },
        { href: "/login", label: "Trocar conta" },
      ]}
    >
      {children}
    </AreaShell>
  );
}

