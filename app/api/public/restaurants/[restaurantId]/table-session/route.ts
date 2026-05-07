import { NextResponse } from "next/server";

import { getPublicRestaurantTableSession } from "@/lib/restaurant/service";

type RouteContext = {
  params: Promise<{ restaurantId: string }>;
};

export async function GET(request: Request, { params }: RouteContext) {
  const { restaurantId } = await params;
  const url = new URL(request.url);
  const tableId = url.searchParams.get("tableId");

  if (!tableId) {
    return NextResponse.json({ valid: false }, { status: 400 });
  }

  try {
    const session = await getPublicRestaurantTableSession(restaurantId, tableId);

    if (!session) {
      return NextResponse.json({ valid: false, hasOpenTab: false });
    }

    return NextResponse.json({
      valid: true,
      ...session,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Nao foi possivel validar a mesa armazenada.",
      },
      { status: 400 },
    );
  }
}
