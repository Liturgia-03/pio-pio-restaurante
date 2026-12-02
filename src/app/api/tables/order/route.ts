import { NextResponse } from "next/server";
import { getStaffSession } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  createOrAppendTableOrder,
  RawOrderItemInput,
} from "@/services/tables.service";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body) {
      return NextResponse.json(
        { success: false, message: "Cuerpo JSON inválido" },
        { status: 400 }
      );
    }

    const rawTable = String(body.tableNumber || "").trim();
    if (!rawTable) {
      return NextResponse.json(
        { success: false, message: "El número de mesa es requerido" },
        { status: 400 }
      );
    }

    const tableNumInt = parseInt(rawTable.replace(/\D/g, "") || "0", 10);
    if (isNaN(tableNumInt) || tableNumInt <= 0) {
      return NextResponse.json(
        { success: false, message: "Número de mesa no válido" },
        { status: 400 }
      );
    }

    const normalizedTable = String(tableNumInt);
    const rawItems: RawOrderItemInput[] = Array.isArray(body.items) ? body.items : [];
    if (rawItems.length === 0 || rawItems.length > 50) {
      return NextResponse.json(
        {
          success: false,
          message:
            rawItems.length === 0
              ? "Debes incluir al menos un plato en el pedido"
              : "Un pedido no puede superar los 50 ítems por envío",
        },
        { status: 400 }
      );
    }

    const requestedAddedBy = String(body.addedBy || "CUSTOMER_QR");
    const staffSession = await getStaffSession();

    let addedBy: "CUSTOMER_QR" | "WAITER" | "ADMIN_CASHIER" = "CUSTOMER_QR";
    let addedByName = "Cliente QR";
    let waiterId: string | null = null;

    if (requestedAddedBy !== "WAITER" && requestedAddedBy !== "ADMIN_CASHIER") {
      const ip = getClientIp(request);
      const qrRate = checkRateLimit(`tables_order_qr:${ip}:${normalizedTable}`, 15, 5 * 60 * 1000);
      if (!qrRate.allowed) {
        return NextResponse.json(
          {
            success: false,
            message: `Demasiados pedidos seguidos desde esta mesa. Espera ${qrRate.retryAfterSeconds} segundos.`,
          },
          {
            status: 429,
            headers: { "Retry-After": String(qrRate.retryAfterSeconds) },
          }
        );
      }
    }

    if (requestedAddedBy === "WAITER" || requestedAddedBy === "ADMIN_CASHIER") {
      if (!staffSession) {
        return NextResponse.json(
          { success: false, message: "No autorizado para crear comandas de personal" },
          { status: 401 }
        );
      }

      if (requestedAddedBy === "ADMIN_CASHIER") {
        if (staffSession.type !== "ADMIN") {
          return NextResponse.json(
            { success: false, message: "Acción exclusiva de caja/administración" },
            { status: 403 }
          );
        }
        addedBy = "ADMIN_CASHIER";
        addedByName = staffSession.user.name || "Caja";
        waiterId = body.waiterId ? String(body.waiterId) : null;
      } else {
        addedBy = "WAITER";
        if (staffSession.type === "WAITER") {
          waiterId = staffSession.waiter.waiterId;
          addedByName = staffSession.waiter.name || "Mesero";
        } else {
          waiterId = body.waiterId ? String(body.waiterId) : null;
          addedByName = String(body.addedByName || staffSession.user.name || "Mesero");
        }
      }
    }

    for (const item of rawItems) {
      const qty = Number(item.quantity ?? 1);
      if (!Number.isInteger(qty) || qty < 1 || qty > 100) {
        return NextResponse.json(
          { success: false, message: "Cantidad de plato inválida (debe ser un entero entre 1 y 100)" },
          { status: 400 }
        );
      }
      if (!item.dishId || typeof item.dishId !== "string") {
        return NextResponse.json(
          { success: false, message: "Cada producto debe incluir su identificador oficial de plato" },
          { status: 400 }
        );
      }
    }

    const result = await createOrAppendTableOrder({
      normalizedTable,
      rawItems,
      addedBy,
      addedByName,
      waiterId,
    });

    return NextResponse.json({
      success: true,
      message:
        addedBy === "CUSTOMER_QR"
          ? "¡Pedido enviado a la mesa con éxito!"
          : "Comanda registrada correctamente",
      data: {
        sessionId: result.sessionId,
        tableNumber: normalizedTable,
        round: result.roundNumber,
      },
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "";
    if (msg === "TABLE_NOT_FOUND") {
      return NextResponse.json(
        { success: false, message: "La mesa seleccionada no existe o no está habilitada en el salón" },
        { status: 404 }
      );
    }
    if (msg === "SESSION_BILL_REQUESTED") {
      return NextResponse.json(
        {
          success: false,
          message: "La cuenta de esta mesa ya fue solicitada. Pide al mesero si deseas agregar algo más.",
        },
        { status: 400 }
      );
    }
    if (msg === "DISH_NOT_FOUND") {
      return NextResponse.json(
        { success: false, message: "Uno de los platos seleccionados ya no existe en el menú" },
        { status: 400 }
      );
    }
    if (msg.startsWith("DISH_UNAVAILABLE:")) {
      return NextResponse.json(
        { success: false, message: `El plato "${msg.split(":")[1]}" está agotado actualmente` },
        { status: 400 }
      );
    }
    if (msg.startsWith("PORTION_NOT_FOUND:")) {
      return NextResponse.json(
        { success: false, message: `Porción no válida para "${msg.split(":")[1]}"` },
        { status: 400 }
      );
    }

    console.error("Error al registrar pedido en mesa:", error);
    return NextResponse.json(
      { success: false, message: "Error al registrar pedido en mesa" },
      { status: 500 }
    );
  }
}
