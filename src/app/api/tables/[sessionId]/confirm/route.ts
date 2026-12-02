import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getStaffSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  try {
    const staff = await getStaffSession();
    if (!staff) {
      return NextResponse.json(
        { success: false, message: "No autorizado" },
        { status: 401 }
      );
    }

    const { sessionId } = await params;
    const body = await request.json().catch(() => ({}));
    const rawAction = String(body.action || "confirm").trim().toLowerCase();
    const isConfirm = rawAction === "confirm";

    const result = await prisma.$transaction(async (tx) => {
      const preSession = await tx.tableSession.findUnique({
        where: { id: sessionId },
        select: { tableNumber: true },
      });

      if (!preSession) {
        return { error: "Sesión de mesa no encontrada", status: 404 as const };
      }

      const lockKey = `pio_table_${preSession.tableNumber}`;
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`;

      const session = await tx.tableSession.findUnique({
        where: { id: sessionId },
        include: { items: true },
      });

      if (!session) {
        return { error: "Sesión de mesa no encontrada", status: 404 as const };
      }

      if (session.status === "CLOSED" || session.status === "CANCELLED") {
        return { error: "Esta sesión de mesa ya fue cerrada o anulada", status: 400 as const };
      }

      if (isConfirm) {
        await tx.orderItem.updateMany({
          where: {
            tableSessionId: sessionId,
            status: "PENDING_CONFIRMATION",
          },
          data: { status: "CONFIRMED" },
        });

        const validItems = await tx.orderItem.findMany({
          where: {
            tableSessionId: sessionId,
            status: { not: "CANCELLED" },
          },
        });

        const total = validItems.reduce((acc, it) => acc + Number(it.subtotal), 0);

        const updateData: { status: "OPEN"; total: number; waiterId?: string } = {
          status: "OPEN",
          total,
        };
        if (staff.type === "WAITER") {
          updateData.waiterId = staff.waiter.waiterId;
        } else if (body.waiterId) {
          updateData.waiterId = String(body.waiterId);
        }

        await tx.tableSession.update({
          where: { id: sessionId },
          data: updateData,
        });

        return {
          status: 200 as const,
          message: "Pedido confirmado y marchado a cocina exitosamente",
        };
      } else {
        await tx.orderItem.updateMany({
          where: {
            tableSessionId: sessionId,
            status: "PENDING_CONFIRMATION",
          },
          data: {
            status: "CANCELLED",
            cancelledReason: String(body.reason || "Rechazado por mesero o caja"),
          },
        });

        const confirmedItems = await tx.orderItem.findMany({
          where: {
            tableSessionId: sessionId,
            status: "CONFIRMED",
          },
        });

        if (confirmedItems.length === 0) {
          await tx.tableSession.update({
            where: { id: sessionId },
            data: {
              status: "CANCELLED",
              closedAt: new Date(),
              closedBy: "Pedido QR rechazado",
              total: 0,
            },
          });
        } else {
          const total = confirmedItems.reduce((acc, it) => acc + Number(it.subtotal), 0);
          await tx.tableSession.update({
            where: { id: sessionId },
            data: { status: "OPEN", total },
          });
        }

        return {
          status: 200 as const,
          message: "Pedido rechazado y removido de la comanda",
        };
      }
    });

    if ("error" in result) {
      return NextResponse.json(
        { success: false, message: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json({ success: true, message: result.message });
  } catch (error) {
    console.error("Error al confirmar pedido:", error);
    return NextResponse.json(
      { success: false, message: "Error al procesar confirmación" },
      { status: 500 }
    );
  }
}
