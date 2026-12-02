import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { parseSessionPayment, roundCop } from "@/lib/caja-helpers";
import { getBogotaDayBounds } from "@/lib/formatters";

export const dynamic = "force-dynamic";

// GET: Estadísticas ejecutivas consolidadas en tiempo real para el Dueño (Super Admin)
export async function GET() {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json(
        { success: false, message: "No autenticado", error: "Unauthorized" },
        { status: 401 }
      );
    }
    if (session.role !== "SUPER_ADMIN") {
      return NextResponse.json(
        { success: false, message: "Acceso exclusivo para Super Admin", error: "Forbidden" },
        { status: 403 }
      );
    }

    const { startDate, endDate } = getBogotaDayBounds();

    const activeShift = await prisma.cashShift.findFirst({
      where: { status: "OPEN" },
      orderBy: { openedAt: "desc" },
    });

    const paidSessionsToday = await prisma.tableSession.findMany({
      where: {
        status: { not: "CANCELLED" },
        OR: [
          { paidAt: { gte: startDate, lte: endDate } },
          {
            paidAt: null,
            status: "CLOSED",
            closedAt: { gte: startDate, lte: endDate },
          },
        ],
      },
      include: {
        items: {
          where: { status: { not: "CANCELLED" } },
        },
        payment: true,
      },
      orderBy: [{ paidAt: "desc" }, { closedAt: "desc" }],
    });

    let salesTotal = 0;
    let salesCash = 0;
    let salesDigital = 0;
    let salesCard = 0;
    let salesMesas = 0;
    let salesBarra = 0;

    paidSessionsToday.forEach((s) => {
      const parsed = parseSessionPayment(s);
      salesTotal = roundCop(salesTotal + parsed.total);
      salesCash = roundCop(salesCash + parsed.cash);
      salesDigital = roundCop(salesDigital + parsed.digital);
      salesCard = roundCop(salesCard + parsed.card);

      if (s.tableNumber.toUpperCase().includes("BARRA")) {
        salesBarra = roundCop(salesBarra + parsed.total);
      } else {
        salesMesas = roundCop(salesMesas + parsed.total);
      }
    });

    const expensesToday = await prisma.expense.findMany({
      where: {
        date: { gte: startDate, lte: endDate },
      },
      orderBy: { date: "desc" },
    });

    let expensesTotal = 0;
    let expensesCash = 0;
    let expensesDigital = 0;

    expensesToday.forEach((exp) => {
      const amt = roundCop(exp.amount || 0);
      expensesTotal = roundCop(expensesTotal + amt);
      if (exp.paymentMethod === "CASH") {
        expensesCash = roundCop(expensesCash + amt);
      } else {
        expensesDigital = roundCop(expensesDigital + amt);
      }
    });

    const shiftInitialCash = activeShift ? roundCop(activeShift.initialCash || 0) : 0;
    const expectedCashInDrawer = roundCop(shiftInitialCash + salesCash - expensesCash);
    const netProfitToday = roundCop(salesTotal - expensesTotal);

    const activeTables = await prisma.tableSession.findMany({
      where: {
        status: { in: ["OPEN", "PENDING_CONFIRMATION", "BILL_REQUESTED"] },
      },
      include: {
        items: {
          where: { status: { not: "CANCELLED" } },
        },
        waiter: {
          select: { name: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const pendingConfirmationCount = activeTables.filter(
      (t) => t.status === "PENDING_CONFIRMATION"
    ).length;
    const billRequestedCount = activeTables.filter(
      (t) => t.status === "BILL_REQUESTED"
    ).length;
    const totalPendingCashInTables = roundCop(
      activeTables
        .filter((t) => !t.paidAt)
        .reduce((acc, t) => acc + Number(t.total || 0), 0)
    );

    const activeMasterTablesCount = await prisma.restaurantTable.count({
      where: { isActive: true },
    });
    const totalTablesCount =
      activeMasterTablesCount > 0
        ? activeMasterTablesCount
        : (
            await prisma.restaurantSettings.findFirst({
              select: { totalTables: true },
            })
          )?.totalTables || 15;
    const occupiedTablesCount = activeTables.filter((t) => !t.tableNumber.toUpperCase().includes("BARRA")).length;
    const freeTablesCount = Math.max(0, totalTablesCount - occupiedTablesCount);

    const recentSalesFeed = paidSessionsToday.slice(0, 8).map((s) => {
      const parsed = parseSessionPayment(s);
      return {
        id: s.id,
        tableNumber: s.tableNumber,
        total: parsed.total,
        cash: parsed.cash,
        digital: parsed.digital,
        card: parsed.card,
        closedAt: s.paidAt || s.closedAt,
        closedBy: s.closedBy || "Caja",
        itemsCount: s.items.length,
      };
    });

    const recentExpensesFeed = expensesToday.slice(0, 8).map((e) => ({
      id: e.id,
      description: e.description,
      amount: roundCop(e.amount),
      category: e.category,
      paymentMethod: e.paymentMethod,
      responsible: e.responsible,
      receiptNumber: e.receiptNumber,
      date: e.date,
    }));

    return NextResponse.json({
      success: true,
      data: {
        timestamp: new Date().toISOString(),
        shift: activeShift
          ? {
              id: activeShift.id,
              status: activeShift.status,
              openedAt: activeShift.openedAt,
              openedBy: activeShift.openedBy,
              initialCash: shiftInitialCash,
            }
          : null,
        kpis: {
          salesTotal,
          salesCash,
          salesDigital: roundCop(salesDigital + salesCard),
          salesCount: paidSessionsToday.length,
          salesMesas,
          salesBarra,
          expensesTotal,
          expensesCash,
          expensesDigital,
          expensesCount: expensesToday.length,
          expectedCashInDrawer,
          netProfitToday,
        },
        salon: {
          totalTables: totalTablesCount,
          occupiedTables: occupiedTablesCount,
          freeTables: freeTablesCount,
          pendingConfirmationCount,
          billRequestedCount,
          totalPendingCashInTables,
          activeSessionsCount: activeTables.length,
        },
        recentSales: recentSalesFeed,
        recentExpenses: recentExpensesFeed,
      },
    });
  } catch (error) {
    console.error("Error al obtener estadísticas del dueño:", error);
    return NextResponse.json(
      { success: false, message: "Error al obtener estadísticas" },
      { status: 500 }
    );
  }
}
