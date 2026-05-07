import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { getOptionalProfile } from "@/lib/auth/dal";
import { getWaiterDashboardView } from "@/lib/restaurant/service";
import { getRestaurantWaiterCookieName } from "@/lib/restaurant/waiter-session";

export async function GET() {
  const profile = await getOptionalProfile();

  if (!profile || profile.role !== "GARCOM" || !profile.restaurantId) {
    return NextResponse.json({ error: "Nao autorizado." }, { status: 401 });
  }

  const cookieStore = await cookies();
  const selectedWaiterId =
    cookieStore.get(getRestaurantWaiterCookieName(profile.restaurantId))?.value ?? null;

  const view = await getWaiterDashboardView(profile.restaurantId, selectedWaiterId);

  return NextResponse.json(view);
}
