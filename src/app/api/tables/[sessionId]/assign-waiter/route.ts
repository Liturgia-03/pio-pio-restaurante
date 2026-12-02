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

    const session = await prisma.tableSession.findUnique({
      where: { id: sessionId },
      include: {
        waiter: {
          select: { id: true, name: true },
        },
      },
    });

    if (!session) {
      return NextResponse.json(
        { success: false, message: "Sesión de mesa no encontrada" },
        { status: 404 }
      );
    }

    let newWaiterId: string | null = null;
    let waiterName = "Sin asignar (Atención en Caja)";

    if (body.waiterId && body.waiterId !== "none") {
      const targetWaiterId =
        staff.type === "WAITER" ? staff.waiter.waiterId : String(body.waiterId);

      const waiter = await prisma.waiter.findUnique({
        where: { id: targetWaiterId },
        select: { id: true, name: true, isActive: true },
      });

      if (!waiter || !waiter.isActive) {
        return NextResponse.json(
          { success: false, message: "El mesero especificado no existe o está inactivo" },
          { status: 404 }
        );
      }

      newWaiterId = waiter.id;
      waiterName = waiter.name;
    }

    const updatedSession = await prisma.tableSession.update({
      where: { id: sessionId },
      data: { waiterId: newWaiterId },
      include: {
        waiter: {
          select: { id: true, name: true },
        },
      },
    });

    return NextResponse.json({
      success: true,
      message: newWaiterId
        ? `Mesa #${session.tableNumber} asignada al mesero ${waiterName}`
        : `Mesa #${session.tableNumber} liberada de asignación (Atención en Caja)`,
      data: updatedSession,
    });
  } catch (error) {
    console.error("Error al asignar mesero a la mesa:", error);
    return NextResponse.json(
      { success: false, message: "Error interno al asignar mesero" },
      { status: 500 }
    );
  }
}
