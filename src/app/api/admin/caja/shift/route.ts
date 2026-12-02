import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import {
  closeCashShift,
  getCashShiftOverview,
  openCashShift,
} from "@/services/caja.service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const authUser = await getSessionUser();
    if (!authUser || (authUser.role !== "ADMIN" && authUser.role !== "SUPER_ADMIN")) {
      return NextResponse.json({ success: false, message: "No autorizado" }, { status: 401 });
    }

    const data = await getCashShiftOverview();
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error("Error al consultar turno de caja:", error);
    return NextResponse.json(
      { success: false, message: "Error al consultar turno de caja" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const authUser = await getSessionUser();
    if (!authUser || (authUser.role !== "ADMIN" && authUser.role !== "SUPER_ADMIN")) {
      return NextResponse.json({ success: false, message: "No autorizado" }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const rawInitialCash = Number(body.initialCash ?? 0);
    if (!Number.isFinite(rawInitialCash) || rawInitialCash < 0) {
      return NextResponse.json(
        { success: false, message: "La base inicial en efectivo debe ser un número válido >= 0" },
        { status: 400 }
      );
    }

    const requestedOpener = typeof body.openedBy === "string" ? body.openedBy.trim() : "";
    const openedByLabel =
      requestedOpener && requestedOpener !== authUser.name
        ? `${requestedOpener} (${authUser.name})`
        : authUser.name || "Admin en Caja";
    const notesStr = typeof body.notes === "string" ? body.notes.trim() : "";

    const result = await openCashShift({
      initialCash: rawInitialCash,
      openedByLabel,
      notesStr,
    });

    if ("error" in result) {
      return NextResponse.json({ success: false, message: result.error }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: `Turno de caja abierto exitosamente con base de $${Number(result.shift.initialCash).toLocaleString()}`,
      data: result.shift,
    });
  } catch (error) {
    console.error("Error al abrir turno de caja:", error);
    return NextResponse.json(
      { success: false, message: "Error al abrir turno de caja" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const authUser = await getSessionUser();
    if (!authUser || (authUser.role !== "ADMIN" && authUser.role !== "SUPER_ADMIN")) {
      return NextResponse.json({ success: false, message: "No autorizado" }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const shiftId = typeof body.shiftId === "string" ? body.shiftId.trim() : "";
    const realCounted = Number(body.actualCash ?? 0);
    const baseLeft = Number(body.baseLeftForNext ?? 0);

    if (!shiftId) {
      return NextResponse.json({ success: false, message: "ID de turno requerido" }, { status: 400 });
    }

    if (!Number.isFinite(realCounted) || realCounted < 0 || !Number.isFinite(baseLeft) || baseLeft < 0) {
      return NextResponse.json(
        { success: false, message: "Los montos de efectivo contado y base siguiente deben ser números válidos >= 0" },
        { status: 400 }
      );
    }

    if (baseLeft > realCounted) {
      return NextResponse.json(
        { success: false, message: "La base dejada para el siguiente turno no puede superar el efectivo contado" },
        { status: 400 }
      );
    }

    const requestedCloser = typeof body.closedBy === "string" ? body.closedBy.trim() : "";
    const closedByLabel =
      requestedCloser && requestedCloser !== authUser.name
        ? `${requestedCloser} (${authUser.name})`
        : authUser.name || "Admin en Caja";
    const notesStr = typeof body.notes === "string" ? body.notes.trim() : "";

    const result = await closeCashShift({
      shiftId,
      realCounted,
      baseLeft,
      closedByLabel,
      notesStr,
    });

    if ("error" in result) {
      return NextResponse.json({ success: false, message: result.error }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: `Turno liquidado y cerrado exitosamente. Base dejada en caja: $${result.baseLeft.toLocaleString()} • Efectivo retirado: $${result.withdrawnCash.toLocaleString()} • Diferencia: ${result.difference === 0 ? "Cuadre exacto" : result.difference > 0 ? `Sobrante de $${result.difference.toLocaleString()}` : `Faltante de $${Math.abs(result.difference).toLocaleString()}`}`,
      data: result.updatedShift,
    });
  } catch (error) {
    console.error("Error al liquidar turno de caja:", error);
    return NextResponse.json(
      { success: false, message: "Error al liquidar turno de caja" },
      { status: 500 }
    );
  }
}
