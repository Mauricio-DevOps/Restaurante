"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { requireRole } from "@/lib/auth/dal";
import { selectRestaurantWaiterSchema } from "@/lib/restaurant/schemas";
import { getRestaurantOperationsView } from "@/lib/restaurant/service";
import { getRestaurantWaiterCookieName } from "@/lib/restaurant/waiter-session";

export async function selectCurrentRestaurantWaiterAction(formData: FormData) {
  const viewer = await requireRole("GARCOM");

  if (!viewer.restaurantId || !viewer.restaurant) {
    redirect("/login");
  }

  const parsed = selectRestaurantWaiterSchema.safeParse({
    waiterId: formData.get("waiterId"),
  });

  if (!parsed.success) {
    redirect("/garcom");
  }

  const operationsView = await getRestaurantOperationsView(viewer.restaurantId);
  const selectedWaiter = operationsView.waiters.find(
    (waiter) => waiter.id === parsed.data.waiterId,
  );

  if (!selectedWaiter) {
    redirect("/garcom");
  }

  const cookieStore = await cookies();
  cookieStore.set(getRestaurantWaiterCookieName(viewer.restaurantId), selectedWaiter.id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });

  redirect("/garcom");
}
