import { NextResponse } from "next/server";

import { submitPublicOrderSchema } from "@/lib/restaurant/schemas";
import { submitPublicOrder } from "@/lib/restaurant/service";

type RouteContext = {
  params: Promise<{ restaurantId: string }>;
};

export async function POST(request: Request, { params }: RouteContext) {
  const { restaurantId } = await params;
  const body = await request.json().catch(() => null);
  const parsed = submitPublicOrderSchema.safeParse(body);

  if (!parsed.success || parsed.data.restaurantId !== restaurantId) {
    return NextResponse.json(
      { error: "Revise a mesa e os itens do pedido antes de enviar." },
      { status: 400 },
    );
  }

  try {
    const result = await submitPublicOrder(parsed.data);

    return NextResponse.json({
      message: `Pedido enviado para a mesa ${result.tableNumber}.`,
      data: result,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Nao foi possivel enviar o pedido.",
      },
      { status: 400 },
    );
  }
}
