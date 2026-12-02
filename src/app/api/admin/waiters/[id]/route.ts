import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { comparePin, getSessionUser, hashPin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSessionUser();
    if (!session || (session.role !== "ADMIN" && session.role !== "SUPER_ADMIN")) {
      return NextResponse.json(
        { success: false, message: "No autorizado" },
        { status: 401 }
      );
    }

    const { id } = await params;
    const body = await request.json().catch(() => null);
    if (!body) {
      return NextResponse.json(
        { success: false, message: "Cuerpo JSON inválido" },
        { status: 400 }
      );
    }

    const existing = await prisma.waiter.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Mesero no encontrado" },
        { status: 404 }
      );
    }

    const updateData: { name?: string; pin?: string; isActive?: boolean } = {};
    if (body.name !== undefined) {
      const cleanName = String(body.name).trim();
      if (cleanName.length < 2) {
        return NextResponse.json(
          { success: false, message: "El nombre debe tener al menos 2 caracteres" },
          { status: 400 }
        );
      }
      updateData.name = cleanName;
    }

    if (body.pin !== undefined && String(body.pin).trim() !== "") {
      const cleanPin = String(body.pin).trim();
      if (!/^\d{4}$/.test(cleanPin)) {
        return NextResponse.json(
          { success: false, message: "El PIN debe ser numérico de exactamente 4 dígitos" },
          { status: 400 }
        );
      }

      const otherWaiters = await prisma.waiter.findMany({
        where: { id: { not: id } },
        select: { id: true, pin: true },
      });
      for (const w of otherWaiters) {
        if (await comparePin(cleanPin, w.pin)) {
          return NextResponse.json(
            { success: false, message: "Este PIN ya pertenece a otro mesero" },
            { status: 400 }
          );
        }
      }

      updateData.pin = await hashPin(cleanPin);
    }

    if (typeof body.isActive === "boolean") {
      updateData.isActive = body.isActive;
    }

    const updated = await prisma.waiter.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        name: true,
        isActive: true,
        createdAt: true,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Mesero actualizado correctamente",
      data: updated,
    });
  } catch (error) {
    console.error("Error al actualizar mesero:", error);
    return NextResponse.json(
      { success: false, message: "Error al actualizar mesero" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSessionUser();
    if (!session || (session.role !== "ADMIN" && session.role !== "SUPER_ADMIN")) {
      return NextResponse.json(
        { success: false, message: "No autorizado" },
        { status: 401 }
      );
    }

    const { id } = await params;
    const existing = await prisma.waiter.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Mesero no encontrado" },
        { status: 404 }
      );
    }

    // Desvincular mesero de sesiones activas o históricas antes de eliminar
    await prisma.tableSession.updateMany({
      where: { waiterId: id },
      data: { waiterId: null },
    });

    await prisma.waiter.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: "Mesero eliminado correctamente",
    });
  } catch (error) {
    console.error("Error al eliminar mesero:", error);
    return NextResponse.json(
      { success: false, message: "Error al eliminar mesero" },
      { status: 500 }
    );
  }
}
