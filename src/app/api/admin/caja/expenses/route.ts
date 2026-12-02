import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { EXPENSE_CATEGORIES } from "@/lib/caja-helpers";
import {
  createExpenseRecord,
  deleteExpenseRecord,
  listExpenses,
} from "@/services/caja.service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const authUser = await getSessionUser();
    if (!authUser || (authUser.role !== "ADMIN" && authUser.role !== "SUPER_ADMIN")) {
      return NextResponse.json({ success: false, message: "No autorizado" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const result = await listExpenses({
      period: searchParams.get("period"),
      targetDateStr: searchParams.get("date"),
      startParam: searchParams.get("startDate"),
      endParam: searchParams.get("endDate"),
      shiftId: searchParams.get("shiftId"),
      category: searchParams.get("category"),
      limitParam: searchParams.get("limit"),
    });

    return NextResponse.json({
      success: true,
      data: result.data,
      summary: result.summary,
      periodBounds: result.periodBounds,
    });
  } catch (error) {
    console.error("Error al obtener gastos:", error);
    return NextResponse.json(
      { success: false, message: "Error al obtener gastos" },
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
    const rawCategory = String(body.category || "VARIOS").trim();
    const category = Object.prototype.hasOwnProperty.call(EXPENSE_CATEGORIES, rawCategory)
      ? rawCategory
      : "VARIOS";
    const description = typeof body.description === "string" ? body.description.trim() : "";
    const amount = Number(body.amount);
    const paymentMethod = body.paymentMethod === "TRANSFER" ? "TRANSFER" : "CASH";
    const requestedResponsible =
      typeof body.responsible === "string" ? body.responsible.trim() : "";
    const responsible =
      requestedResponsible && requestedResponsible !== authUser.name
        ? `${requestedResponsible} (${authUser.name})`
        : authUser.name || "Admin en Caja";
    const receiptNumber =
      typeof body.receiptNumber === "string" ? body.receiptNumber.trim() || null : null;

    if (!description || !Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json(
        { success: false, message: "Descripción y monto finito positivo son requeridos" },
        { status: 400 }
      );
    }

    let expenseDate = new Date();
    if (body.date) {
      const parsed = new Date(body.date);
      if (isNaN(parsed.getTime())) {
        return NextResponse.json(
          { success: false, message: "Fecha de gasto inválida" },
          { status: 400 }
        );
      }
      expenseDate = parsed;
    }

    const expense = await createExpenseRecord({
      category,
      description,
      amount,
      paymentMethod,
      responsible,
      receiptNumber,
      date: expenseDate,
    });

    return NextResponse.json({
      success: true,
      message: `Gasto de $${expense.amount.toLocaleString()} registrado exitosamente`,
      data: expense,
    });
  } catch (error) {
    console.error("Error al registrar gasto:", error);
    return NextResponse.json(
      { success: false, message: "Error al registrar gasto" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const authUser = await getSessionUser();
    if (!authUser || (authUser.role !== "ADMIN" && authUser.role !== "SUPER_ADMIN")) {
      return NextResponse.json({ success: false, message: "No autorizado" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { success: false, message: "ID de gasto requerido" },
        { status: 400 }
      );
    }

    const result = await deleteExpenseRecord({
      id,
      actorName: authUser.name || authUser.email,
      isSuperAdmin: authUser.role === "SUPER_ADMIN",
    });

    if ("error" in result) {
      return NextResponse.json({ success: false, message: result.error }, { status: result.status });
    }

    return NextResponse.json({ success: true, message: "Gasto eliminado correctamente" });
  } catch (error) {
    console.error("Error al eliminar gasto:", error);
    return NextResponse.json(
      { success: false, message: "Error al eliminar gasto" },
      { status: 500 }
    );
  }
}
