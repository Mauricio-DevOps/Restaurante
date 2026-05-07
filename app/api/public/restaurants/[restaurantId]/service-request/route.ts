import { NextResponse } from "next/server";

import { submitPublicServiceRequestSchema } from "@/lib/restaurant/schemas";
import { createPublicServiceRequest } from "@/lib/restaurant/service";

type RouteContext = {
  params: Promise<{ restaurantId: string }>;
};

export async function POST(request: Request, { params }: RouteContext) {
  const { restaurantId } = await params;
  const body = await request.json().catch(() => null);
  const parsed = submitPublicServiceRequestSchema.safeParse(body);

  if (!parsed.success || parsed.data.restaurantId !== restaurantId) {
    return NextResponse.json(
      { error: "Revise a mesa antes de enviar a solicitacao." },
      { status: 400 },
    );
  }

  try {
    const result = await createPublicServiceRequest(parsed.data);

    return NextResponse.json({
      message:
        result.type === "PEDIR_CONTA"
          ? `Pedido de conta enviado para a mesa ${result.tableNumber}.`
          : `Chamado enviado para a mesa ${result.tableNumber}.`,
      data: result,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Nao foi possivel registrar a solicitacao.",
      },
      { status: 400 },
    );
  }
}
