import { AreaShell } from "@/components/layout/area-shell";
import { ShareMenuButton } from "@/components/restaurant/share-menu-button";
import { requireRole } from "@/lib/auth/dal";

export default async function RestauranteLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const viewer = await requireRole("ADMIN_RESTAURANTE");

  if (!viewer.restaurantId || !viewer.restaurant) {
    throw new Error("Administrador sem restaurante vinculado.");
  }

  return (
    <AreaShell
      areaLabel="Painel do Restaurante"
      areaDescription="Operacao do restaurante, cardapio, mesas, garcons e aparencia."
      accentClassName="from-orange-500 to-amber-600"
      navItems={[
        { href: "/restaurante", label: "Resumo" },
        { href: "/restaurante/operacao", label: "Operacao" },
        { href: "/restaurante/cardapio", label: "Editar cardapio" },
        { href: "/login", label: "Trocar conta" },
      ]}
      asideChildren={<ShareMenuButton restaurantId={viewer.restaurantId} />}
    >
      {children}
    </AreaShell>
  );
}
