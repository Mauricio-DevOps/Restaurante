import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { getOptionalProfile } from "@/lib/auth/dal";
import { updateOperationalEventStatusSchema } from "@/lib/restaurant/schemas";
import { updateOperationalEventStatus } from "@/lib/restaurant/service";
import { getRestaurantWaiterCookieName } from "@/lib/restaurant/waiter-session";

export async function POST(request: Request) {
  const profile = await getOptionalProfile();

  if (!profile || profile.role !== "GARCOM" || !profile.restaurantId) {
    return NextResponse.json({ error: "Nao autorizado." }, { status: 401 });
  }

  const cookieStore = await cookies();
  const selectedWaiterId =
    cookieStore.get(getRestaurantWaiterCookieName(profile.restaurantId))?.value ?? null;

  if (!selectedWaiterId) {
    return NextResponse.json(
      { error: "Selecione qual garcom voce representa antes de atender os eventos." },
      { status: 400 },
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = updateOperationalEventStatusSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Revise o evento antes de atualizar o status." },
      { status: 400 },
    );
  }

  try {
    await updateOperationalEventStatus(profile.restaurantId, selectedWaiterId, parsed.data);

    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Nao foi possivel atualizar o evento.",
      },
      { status: 400 },
    );
  }
}
