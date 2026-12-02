import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { callWaiterSchema } from "@/lib/validations";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const ipLimit = checkRateLimit(`call_waiter_ip:${ip}`, 10, 2 * 60 * 1000);
    if (!ipLimit.allowed) {
      return NextResponse.json(
        {
          success: false,
          message: `Por favor espera ${ipLimit.retryAfterSeconds} segundos antes de volver a llamar al mesero.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(ipLimit.retryAfterSeconds) },
        }
      );
    }

    const rawBody = await request.json().catch(() => null);
    const parsed = callWaiterSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: "Número de mesa o motivo no válido" },
        { status: 400 }
      );
    }

    const rawTable = String(parsed.data.tableNumber).trim();
    const tableNumInt = parseInt(rawTable.replace(/\D/g, "") || "0", 10);

    if (isNaN(tableNumInt) || tableNumInt <= 0) {
      return NextResponse.json(
        { success: false, message: "Número de mesa no válido" },
        { status: 400 }
      );
    }

    const normalizedTable = String(tableNumInt);
    const tableLimit = checkRateLimit(`call_waiter_table:${ip}:${normalizedTable}`, 3, 2 * 60 * 1000);
    if (!tableLimit.allowed) {
      return NextResponse.json(
        {
          success: false,
          message: `Ya notificamos al mesero para la Mesa #${normalizedTable}. Espera ${tableLimit.retryAfterSeconds} segundos.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(tableLimit.retryAfterSeconds) },
        }
      );
    }

    // Buscar sesión activa de la mesa
    const activeSession = await prisma.tableSession.findFirst({
      where: {
        tableNumber: normalizedTable,
        status: { notIn: ["CLOSED", "CANCELLED"] },
      },
    });

    if (!activeSession) {
      return NextResponse.json(
        {
          success: false,
          message: `No hay una orden activa en la Mesa #${normalizedTable}. Puedes realizar tu pedido desde el menú.`,
        },
        { status: 404 }
      );
    }

    // Agregar ítem de notificación de mesero (marcado como notificación de sistema para no bloquear la cuenta)
    await prisma.orderItem.create({
      data: {
        tableSessionId: activeSession.id,
        dishName: "🔔 Llamado de Mesero (Atención en Mesa)",
        unitPrice: 0,
        quantity: 1,
        subtotal: 0,
        notes: parsed.data.reason || "El cliente solicita asistencia de un mesero en la mesa",
        addedBy: "CUSTOMER_QR",
        addedByName: "Cliente QR",
        round: 1,
        status: "CONFIRMED",
        isSystemNotification: true,
      },
    });

    return NextResponse.json({
      success: true,
      message: `¡Mesero notificado para la Mesa #${normalizedTable}! En breve se acercarán a atenderte.`,
    });
  } catch (error: unknown) {
    console.error("Error al llamar mesero:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Error al llamar mesero",
        error: "Internal error",
      },
      { status: 500 }
    );
  }
}
