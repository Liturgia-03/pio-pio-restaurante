import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { buildPaymentBreakdown, roundCop } from "@/lib/caja-helpers";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  props: { params: Promise<{ sessionId: string }> }
) {
  return PATCH(request, props);
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  try {
    const authUser = await getSessionUser();
    if (!authUser || (authUser.role !== "ADMIN" && authUser.role !== "SUPER_ADMIN")) {
      return NextResponse.json(
        { success: false, message: "No autorizado" },
        { status: 401 }
      );
    }

    const { sessionId } = await params;
    const body = await request.json().catch(() => ({}));

    const {
      paymentMethod,
      cashPaidAmount,
      cashChange,
      mixedCash,
      mixedTransfer,
    } = body;

    const now = new Date();
    const actorName = authUser.name || "Admin en Barra";

    const result = await prisma.$transaction(async (tx) => {
      const lockKey = `pio_barra_deliver_${sessionId}`;
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`;

      const session = await tx.tableSession.findUnique({
        where: { id: sessionId },
        include: { items: true, payment: true },
      });

      if (!session) {
        return { error: "Pedido de barra no encontrado", status: 404 as const };
      }

      if (session.status === "CLOSED") {
        return { error: "Este pedido ya fue entregado y cobrado", status: 400 as const };
      }

      if (session.status === "CANCELLED") {
        return { error: "Este pedido fue anulado", status: 400 as const };
      }

      const validItems = session.items.filter((it) => it.status !== "CANCELLED");
      const finalTotal = roundCop(validItems.reduce((acc, it) => acc + Number(it.subtotal), 0));

      const wasAlreadyPaid = Boolean(session.payment) || Boolean(session.paidAt) || Boolean(session.closedBy?.startsWith("PAGADO_PREVIO"));

      let finalClosedBy = "";
      let assignedShiftId = session.cashShiftId;
      let assignedPaidAt = session.paidAt;

      if (wasAlreadyPaid) {
        const prevMethod = session.closedBy?.replace("PAGADO_PREVIO: ", "") || "Pagado";
        finalClosedBy = `${actorName} en Barra [Entregado] • ${prevMethod}`;
        assignedPaidAt = session.paidAt ?? session.createdAt;
      } else {
        const activeShift = await tx.cashShift.findFirst({
          where: { status: "OPEN" },
          orderBy: { openedAt: "desc" },
          select: { id: true },
        });
        assignedShiftId = activeShift ? activeShift.id : null;
        assignedPaidAt = now;

        const breakdown = buildPaymentBreakdown({
          paymentMethod,
          total: finalTotal,
          mixedCash,
          mixedTransfer,
          cashPaidAmount,
          cashChange,
        });

        let paymentDesc = "Efectivo";
        if (breakdown.method === "CASH") {
          paymentDesc = `Efectivo${
            breakdown.cashPaid
              ? ` (Paga: $${breakdown.cashPaid.toLocaleString()}, Cambio: $${Number(breakdown.cashChange || 0).toLocaleString()})`
              : ""
          }`;
        } else if (breakdown.method === "NEQUI") {
          paymentDesc = "Nequi/Daviplata";
        } else if (breakdown.method === "CARD") {
          paymentDesc = "Datáfono/Tarjeta";
        } else if (breakdown.method === "MIXED") {
          const changeStr =
            breakdown.cashChange && breakdown.cashChange > 0
              ? `, Cambio: $${breakdown.cashChange.toLocaleString()}`
              : "";
          paymentDesc = `Pago Mixto (Efectivo: $${breakdown.cashAmount.toLocaleString()}${changeStr} + Nequi: $${breakdown.digitalAmount.toLocaleString()})`;
        }
        finalClosedBy = `${actorName} en Barra [Cobrado al Entregar] • ${paymentDesc}`;

        await tx.sessionPayment.upsert({
          where: { tableSessionId: sessionId },
          update: {
            method: breakdown.method,
            cashAmount: breakdown.cashAmount,
            digitalAmount: breakdown.digitalAmount,
            cardAmount: breakdown.cardAmount,
            cashPaid: breakdown.cashPaid,
            cashChange: breakdown.cashChange,
          },
          create: {
            tableSessionId: sessionId,
            method: breakdown.method,
            cashAmount: breakdown.cashAmount,
            digitalAmount: breakdown.digitalAmount,
            cardAmount: breakdown.cardAmount,
            cashPaid: breakdown.cashPaid,
            cashChange: breakdown.cashChange,
          },
        });
      }

      await tx.orderItem.updateMany({
        where: {
          tableSessionId: sessionId,
          deliveredAt: null,
        },
        data: {
          deliveredAt: now,
        },
      });

      const updateGuard = await tx.tableSession.updateMany({
        where: {
          id: sessionId,
          status: { notIn: ["CLOSED", "CANCELLED"] },
        },
        data: {
          status: "CLOSED",
          total: finalTotal,
          deliveredAt: now,
          paidAt: assignedPaidAt,
          closedAt: now,
          cashShiftId: assignedShiftId,
          closedBy: finalClosedBy,
        },
      });

      if (updateGuard.count === 0) {
        return { error: "Este pedido ya fue despachado por otra petición", status: 409 as const };
      }

      const updated = await tx.tableSession.findUnique({
        where: { id: sessionId },
        include: { items: true, payment: true },
      });

      if (!updated) {
        return { error: "Pedido de barra no encontrado", status: 404 as const };
      }

      return { status: 200 as const, updated };
    });

    if ("error" in result) {
      return NextResponse.json(
        { success: false, message: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Pedido ${result.updated.tableNumber} marcado como entregado y cobrado`,
      data: result.updated,
    });
  } catch (error) {
    console.error("Error al marcar pedido entregado en barra:", error);
    return NextResponse.json(
      { success: false, message: "Error al entregar pedido" },
      { status: 500 }
    );
  }
}
