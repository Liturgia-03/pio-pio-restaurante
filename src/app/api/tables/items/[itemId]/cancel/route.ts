import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { roundCop } from "@/lib/caja-helpers";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ itemId: string }> }
) {
  try {
    const authUser = await getSessionUser();
    if (!authUser || (authUser.role !== "ADMIN" && authUser.role !== "SUPER_ADMIN")) {
      return NextResponse.json(
        { success: false, message: "Acción exclusiva de caja/administración" },
        { status: 401 }
      );
    }

    const { itemId } = await params;
    const body = await request.json().catch(() => ({}));
    const actorName = authUser.name || authUser.email || "Administrador en Caja";
    const reason = String(body.reason || "").trim() || `Anulado por ${actorName}`;

    const result = await prisma.$transaction(async (tx) => {
      const preItem = await tx.orderItem.findUnique({
        where: { id: itemId },
        include: { tableSession: { select: { id: true, tableNumber: true, status: true } } },
      });

      if (!preItem) {
        return { error: "Ítem no encontrado", status: 404 as const };
      }

      const lockKey = `pio_table_${preItem.tableSession.tableNumber}`;
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`;

      const item = await tx.orderItem.findUnique({
        where: { id: itemId },
        include: { tableSession: { select: { id: true, tableNumber: true, status: true } } },
      });

      if (!item) {
        return { error: "Ítem no encontrado", status: 404 as const };
      }

      if (item.tableSession.status === "CLOSED" || item.tableSession.status === "CANCELLED") {
        return {
          error: "No se pueden anular ítems de una cuenta que ya fue cobrada o anulada",
          status: 400 as const,
        };
      }

      if (item.status === "CANCELLED") {
        return { error: "Este ítem ya fue anulado previamente", status: 400 as const };
      }

      await tx.orderItem.update({
        where: { id: itemId },
        data: {
          status: "CANCELLED",
          cancelledReason: reason,
        },
      });

      const remainingItems = await tx.orderItem.findMany({
        where: {
          tableSessionId: item.tableSessionId,
          status: { not: "CANCELLED" },
        },
      });

      const newTotal = roundCop(
        remainingItems.reduce((acc, it) => acc + Number(it.subtotal), 0)
      );

      await tx.tableSession.update({
        where: { id: item.tableSessionId },
        data: {
          total: newTotal,
          ...(remainingItems.length === 0
            ? {
                status: "CANCELLED",
                closedAt: new Date(),
                closedBy: `Cancelación total por ${actorName}`,
              }
            : {}),
        },
      });

      await tx.auditLog.create({
        data: {
          action: "CANCEL_ORDER_ITEM",
          description: `Anulación de ítem "${item.quantity}x ${item.dishName}" en ${item.tableSession.tableNumber}`,
          reason,
          approvedBy: actorName,
          targetId: item.tableSessionId,
          targetType: "SESSION",
          previousData: JSON.stringify({
            itemId: item.id,
            dishName: item.dishName,
            quantity: item.quantity,
            subtotal: Number(item.subtotal),
          }),
          newData: JSON.stringify({
            newTotal,
            remainingCount: remainingItems.length,
          }),
        },
      });

      return { status: 200 as const, newTotal };
    });

    if ("error" in result) {
      return NextResponse.json(
        { success: false, message: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Ítem anulado correctamente",
      data: { newTotal: result.newTotal },
    });
  } catch (error) {
    console.error("Error al anular ítem:", error);
    return NextResponse.json(
      { success: false, message: "Error al anular ítem" },
      { status: 500 }
    );
  }
}
