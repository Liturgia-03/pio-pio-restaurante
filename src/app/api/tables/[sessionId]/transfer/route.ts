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
    const body = await request.json().catch(() => null);
    if (!body) {
      return NextResponse.json(
        { success: false, message: "Cuerpo JSON inválido" },
        { status: 400 }
      );
    }

    const rawNewTable = String(body.newTableNumber || "").trim();
    const tableNumInt = parseInt(rawNewTable.replace(/\D/g, "") || "0", 10);
    if (isNaN(tableNumInt) || tableNumInt <= 0) {
      return NextResponse.json(
        { success: false, message: "Número de mesa de destino no válido" },
        { status: 400 }
      );
    }

    const normalizedNewTable = String(tableNumInt);

    const result = await prisma.$transaction(async (tx) => {
      const targetTable = await tx.restaurantTable.findFirst({
        where: { number: normalizedNewTable, isActive: true },
        select: { id: true },
      });

      if (!targetTable) {
        return {
          error: `La Mesa #${normalizedNewTable} no existe o está inactiva.`,
          status: 404 as const,
        };
      }

      const originSession = await tx.tableSession.findUnique({
        where: { id: sessionId },
      });

      if (!originSession || originSession.status === "CLOSED" || originSession.status === "CANCELLED") {
        return { error: "La sesión de origen no existe o ya está cerrada", status: 404 as const };
      }

      if (originSession.tableNumber === normalizedNewTable) {
        return { error: "La cuenta ya se encuentra en esa mesa", status: 400 as const };
      }

      const lockKeys = [
        `pio_table_${originSession.tableNumber}`,
        `pio_table_${normalizedNewTable}`,
      ].sort();
      for (const lk of lockKeys) {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lk}))`;
      }

      const freshOrigin = await tx.tableSession.findUnique({
        where: { id: sessionId },
      });
      if (!freshOrigin || freshOrigin.status === "CLOSED" || freshOrigin.status === "CANCELLED") {
        return { error: "La sesión de origen ya fue cerrada o anulada", status: 409 as const };
      }

      const occupiedTarget = await tx.tableSession.findFirst({
        where: {
          tableNumber: normalizedNewTable,
          status: { notIn: ["CLOSED", "CANCELLED"] },
        },
      });

      if (occupiedTarget) {
        return {
          error: `La Mesa #${normalizedNewTable} ya está ocupada con otra cuenta activa.`,
          status: 400 as const,
        };
      }

      const updated = await tx.tableSession.update({
        where: { id: sessionId },
        data: { tableNumber: normalizedNewTable },
      });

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
      message: `Cuenta transferida con éxito a la Mesa #${normalizedNewTable}`,
      data: result.updated,
    });
  } catch (error) {
    console.error("Error al transferir mesa:", error);
    return NextResponse.json(
      { success: false, message: "Error al transferir cuenta de mesa" },
      { status: 500 }
    );
  }
}
