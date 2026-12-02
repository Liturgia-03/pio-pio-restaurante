import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { getStaffSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(
  _request: Request,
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
    const now = new Date();

    const txResult = await prisma.$transaction(async (tx) => {
      const sessionMeta = await tx.tableSession.findUnique({
        where: { id: sessionId },
        select: { id: true, tableNumber: true, status: true },
      });

      if (!sessionMeta || sessionMeta.status === "CLOSED" || sessionMeta.status === "CANCELLED") {
        return {
          error: "Sesión de mesa no encontrada o ya cerrada",
          status: 404 as const,
        };
      }

      const lockKey = `pio_table_${sessionMeta.tableNumber}`;
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`;

      const session = await tx.tableSession.findUnique({
        where: { id: sessionId },
        select: { id: true, tableNumber: true, status: true },
      });

      if (!session || session.status === "CLOSED" || session.status === "CANCELLED") {
        return {
          error: "Sesión de mesa no encontrada o ya cerrada",
          status: 404 as const,
        };
      }

      const res = await tx.orderItem.updateMany({
        where: {
          tableSessionId: sessionId,
          status: "CONFIRMED",
          deliveredAt: null,
        },
        data: { deliveredAt: now },
      });

      if (res.count === 0) {
        const confirmedCount = await tx.orderItem.count({
          where: {
            tableSessionId: sessionId,
            status: "CONFIRMED",
          },
        });

        if (confirmedCount === 0) {
          return {
            error: "No hay platos confirmados en cocina para marcar como entregados",
            status: 400 as const,
          };
        }
      } else {
        await tx.tableSession.update({
          where: { id: sessionId },
          data: { deliveredAt: now },
        });
      }

      return {
        status: 200 as const,
        tableNumber: session.tableNumber,
        deliveredCount: res.count,
      };
    });

    if ("error" in txResult) {
      return NextResponse.json(
        { success: false, message: txResult.error },
        { status: txResult.status }
      );
    }

    revalidatePath("/waiter");
    revalidatePath("/admin/tables");
    revalidatePath("/menu");
    revalidatePath("/");

    return NextResponse.json({
      success: true,
      data: {
        sessionId,
        tableNumber: txResult.tableNumber,
        deliveredCount: txResult.deliveredCount,
        deliveredAt: now,
      },
      message: `Mesa #${txResult.tableNumber}: ${
        txResult.deliveredCount > 0
          ? "Pedido / adición marcada como entregada en mesa"
          : "Pedido ya estaba entregado"
      }`,
    });
  } catch (error) {
    console.error("Error al marcar pedido como entregado:", error);
    return NextResponse.json(
      { success: false, message: "Error al actualizar estado de entrega" },
      { status: 500 }
    );
  }
}
