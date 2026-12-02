import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import {
  createBarraOrder,
  getActiveBarraOrders,
  RawBarraItemInput,
} from "@/services/barra.service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const sessionUser = await getSessionUser();
    if (!sessionUser || (sessionUser.role !== "ADMIN" && sessionUser.role !== "SUPER_ADMIN")) {
      return NextResponse.json({ success: false, message: "No autorizado" }, { status: 401 });
    }

    const data = await getActiveBarraOrders();
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error("Error al obtener pedidos de barra:", error);
    return NextResponse.json(
      { success: false, message: "Error interno del servidor" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const sessionUser = await getSessionUser();
    if (!sessionUser || (sessionUser.role !== "ADMIN" && sessionUser.role !== "SUPER_ADMIN")) {
      return NextResponse.json({ success: false, message: "No autorizado" }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    if (!body) {
      return NextResponse.json(
        { success: false, message: "Cuerpo JSON inválido" },
        { status: 400 }
      );
    }

    const {
      customerName = "Cliente Mostrador",
      destination = "LLEVAR",
      items = [],
      paymentTiming = "NOW",
      paymentMethod = "CASH",
      cashPaidAmount,
      cashChange,
      mixedCash,
      mixedTransfer,
      isDeliveredImmediately = false,
    } = body;

    const rawItems: RawBarraItemInput[] = Array.isArray(items) ? items : [];
    if (rawItems.length === 0) {
      return NextResponse.json(
        { success: false, message: "La canasta de pedido debe tener al menos un plato" },
        { status: 400 }
      );
    }

    for (const item of rawItems) {
      const qty = Number(item.quantity ?? 1);
      if (!Number.isInteger(qty) || qty < 1 || qty > 100) {
        return NextResponse.json(
          { success: false, message: "Cantidad inválida en pedido de barra" },
          { status: 400 }
        );
      }
      if (!item.dishId && !item.dishName) {
        return NextResponse.json(
          { success: false, message: "Cada producto de barra debe identificar el plato" },
          { status: 400 }
        );
      }
    }

    const result = await createBarraOrder({
      customerName: String(customerName || ""),
      destination: String(destination || "LLEVAR"),
      rawItems,
      paymentTiming: String(paymentTiming || "NOW"),
      paymentMethod: String(paymentMethod || "CASH"),
      cashPaidAmount,
      cashChange,
      mixedCash,
      mixedTransfer,
      isDeliveredImmediately: Boolean(isDeliveredImmediately),
      actorName: sessionUser.name || "Admin en Barra",
    });

    return NextResponse.json({
      success: true,
      message: result.isDelivered
        ? `Venta cerrada y entregada exitosamente (${result.ticketNumber})`
        : result.isPaid
          ? `Pedido ${result.ticketNumber} pagado y enviado a preparación en cocina`
          : `Pedido ${result.ticketNumber} enviado a cocina (paga al retirar)`,
      data: {
        session: result.session,
        ticketNumber: result.ticketNumber,
        isDelivered: result.isDelivered,
      },
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "";
    if (msg === "DISH_NOT_FOUND") {
      return NextResponse.json(
        { success: false, message: "Uno de los platos de barra no existe en el menú oficial" },
        { status: 400 }
      );
    }
    if (msg.startsWith("PORTION_NOT_FOUND:")) {
      return NextResponse.json(
        { success: false, message: `Porción no válida para "${msg.split(":")[1]}"` },
        { status: 400 }
      );
    }
    console.error("Error al crear pedido en barra:", error);
    return NextResponse.json(
      { success: false, message: "Error al procesar pedido de barra" },
      { status: 500 }
    );
  }
}
