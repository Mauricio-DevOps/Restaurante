import { notFound } from "next/navigation";

import { PublicMenuExperience } from "@/components/restaurant/public-menu-experience";
import { getPublicRestaurantMenuView } from "@/lib/restaurant/service";

type PublicMenuPageProps = {
  params: Promise<{ restaurantId: string }>;
};

export default async function PublicMenuPage({ params }: PublicMenuPageProps) {
  const { restaurantId } = await params;
  const view = await getPublicRestaurantMenuView(restaurantId);

  if (!view) {
    notFound();
  }

  return <PublicMenuExperience view={view} />;
}
