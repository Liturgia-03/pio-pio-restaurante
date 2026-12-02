import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { comparePin, getSessionUser, hashPin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getSessionUser();
    if (!session || (session.role !== "ADMIN" && session.role !== "SUPER_ADMIN")) {
      return NextResponse.json(
        { success: false, message: "No autorizado" },
        { status: 401 }
      );
    }

    const waiters = await prisma.waiter.findMany({
      select: {
        id: true,
        name: true,
        isActive: true,
        createdAt: true,
      },
      orderBy: { name: "asc" },
    });

    return NextResponse.json({
      success: true,
      data: waiters,
    });
  } catch (error) {
    console.error("Error al listar meseros:", error);
    return NextResponse.json(
      { success: false, message: "Error al listar meseros" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSessionUser();
    if (!session || (session.role !== "ADMIN" && session.role !== "SUPER_ADMIN")) {
      return NextResponse.json(
        { success: false, message: "No autorizado" },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body) {
      return NextResponse.json(
        { success: false, message: "Cuerpo JSON inválido" },
        { status: 400 }
      );
    }

    const name = String(body.name || "").trim();
    const pin = String(body.pin || "").trim();

    if (!name || name.length < 2) {
      return NextResponse.json(
        { success: false, message: "El nombre del mesero debe tener al menos 2 caracteres" },
        { status: 400 }
      );
    }

    if (!/^\d{4}$/.test(pin)) {
      return NextResponse.json(
        { success: false, message: "El PIN debe ser numérico de exactamente 4 dígitos" },
        { status: 400 }
      );
    }

    const existingWaiters = await prisma.waiter.findMany({
      select: { id: true, pin: true },
    });
    for (const w of existingWaiters) {
      if (await comparePin(pin, w.pin)) {
        return NextResponse.json(
          { success: false, message: "Este PIN ya está asignado a otro mesero. Elige uno distinto." },
          { status: 400 }
        );
      }
    }

    const hashedPin = await hashPin(pin);
    const newWaiter = await prisma.waiter.create({
      data: {
        name,
        pin: hashedPin,
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        isActive: true,
        createdAt: true,
      },
    });

    return NextResponse.json({
      success: true,
      message: `Mesero "${name}" creado exitosamente`,
      data: newWaiter,
    });
  } catch (error) {
    console.error("Error al crear mesero:", error);
    return NextResponse.json(
      { success: false, message: "Error al crear mesero" },
      { status: 500 }
    );
  }
}
