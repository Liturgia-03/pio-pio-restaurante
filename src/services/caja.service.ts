import { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import {
  buildPaymentBreakdown,
  EXPENSE_CATEGORIES,
  parseSessionPayment,
  roundCop,
} from "@/lib/caja-helpers";
import {
  formatBogotaMonthYear,
  formatDate,
  formatDateTime,
  getBogotaDayBounds,
  getBogotaPeriodBounds,
  getBogotaYear,
} from "@/lib/formatters";

function buildShiftSessionWhere(
  shift: { id: string; openedAt: Date; closedAt?: Date | null },
  nextShiftOpenedAt?: Date | null
): Prisma.TableSessionWhereInput {
  let upperBoundDate: Date | undefined;
  let upperExclusive = false;

  if (shift.closedAt && nextShiftOpenedAt) {
    if (shift.closedAt <= nextShiftOpenedAt) {
      upperBoundDate = shift.closedAt;
    } else {
      upperBoundDate = nextShiftOpenedAt;
      upperExclusive = true;
    }
  } else if (shift.closedAt) {
    upperBoundDate = shift.closedAt;
  } else if (nextShiftOpenedAt) {
    upperBoundDate = nextShiftOpenedAt;
    upperExclusive = true;
  }

  const dateFilter = upperBoundDate
    ? upperExclusive
      ? { gte: shift.openedAt, lt: upperBoundDate }
      : { gte: shift.openedAt, lte: upperBoundDate }
    : { gte: shift.openedAt };

  return {
    status: { not: "CANCELLED" },
    OR: [
      { cashShiftId: shift.id },
      {
        cashShiftId: null,
        OR: [
          { paidAt: dateFilter },
          { paidAt: null, status: "CLOSED", closedAt: dateFilter },
        ],
      },
    ],
  };
}

async function computeShiftTotals(params: {
  db: Prisma.TransactionClient | typeof prisma;
  shift: { id: string; openedAt: Date; closedAt?: Date | null; initialCash: { toString(): string } | number };
}) {
  const nextShift = await params.db.cashShift.findFirst({
    where: {
      openedAt: { gt: params.shift.openedAt },
      id: { not: params.shift.id },
    },
    orderBy: { openedAt: "asc" },
    select: { openedAt: true },
  });

  const [paidSessions, shiftExpenses] = await Promise.all([
    params.db.tableSession.findMany({
      where: buildShiftSessionWhere(params.shift, nextShift?.openedAt),
      include: {
        items: { where: { status: { not: "CANCELLED" } } },
        payment: true,
      },
      orderBy: [{ paidAt: "desc" }, { closedAt: "desc" }],
    }),
    params.db.expense.findMany({
      where: { cashShiftId: params.shift.id },
      orderBy: { date: "desc" },
    }),
  ]);

  let salesCash = 0;
  let salesDigital = 0;
  let salesCard = 0;
  let totalSales = 0;
  let salesMesas = 0;
  let salesBarra = 0;

  for (const session of paidSessions) {
    const parsed = parseSessionPayment(session);
    salesCash = roundCop(salesCash + parsed.cash);
    salesDigital = roundCop(salesDigital + parsed.digital);
    salesCard = roundCop(salesCard + parsed.card);
    totalSales = roundCop(totalSales + parsed.total);

    if (session.tableNumber.startsWith("BARRA")) {
      salesBarra = roundCop(salesBarra + parsed.total);
    } else {
      salesMesas = roundCop(salesMesas + parsed.total);
    }
  }

  let expensesCash = 0;
  let expensesDigital = 0;
  let totalExpenses = 0;

  for (const exp of shiftExpenses) {
    const amt = roundCop(exp.amount || 0);
    totalExpenses = roundCop(totalExpenses + amt);
    if (exp.paymentMethod === "CASH") {
      expensesCash = roundCop(expensesCash + amt);
    } else {
      expensesDigital = roundCop(expensesDigital + amt);
    }
  }

  const initialCash = roundCop(params.shift.initialCash || 0);
  const expectedCash = roundCop(initialCash + salesCash - expensesCash);
  const netProfit = roundCop(totalSales - totalExpenses);

  return {
    paidSessions,
    shiftExpenses,
    salesCash,
    salesDigital,
    salesCard,
    totalSales,
    salesMesas,
    salesBarra,
    expensesCash,
    expensesDigital,
    totalExpenses,
    initialCash,
    expectedCash,
    netProfit,
  };
}

export async function recalculateClosedShiftById(
  tx: Prisma.TransactionClient,
  shiftId: string
) {
  const shift = await tx.cashShift.findUnique({ where: { id: shiftId } });
  if (!shift || shift.status !== "CLOSED") return;

  const totals = await computeShiftTotals({ db: tx, shift });
  const difference =
    shift.actualCash !== null ? roundCop(Number(shift.actualCash) - totals.expectedCash) : null;

  await tx.cashShift.update({
    where: { id: shiftId },
    data: {
      expectedCash: totals.expectedCash,
      difference,
      totalSalesCash: totals.salesCash,
      totalSalesDigital: totals.salesDigital,
      totalSalesCard: totals.salesCard,
      totalExpensesCash: totals.expensesCash,
      totalExpensesDigital: totals.expensesDigital,
      totalSales: totals.totalSales,
      totalExpenses: totals.totalExpenses,
      netProfit: totals.netProfit,
    },
  });
}

export function serializeShiftRecord<
  T extends {
    initialCash: { toString(): string } | number;
    expectedCash: { toString(): string } | number | null;
    actualCash: { toString(): string } | number | null;
    difference: { toString(): string } | number | null;
    baseLeftForNext: { toString(): string } | number | null;
    withdrawnCash: { toString(): string } | number | null;
    totalSalesCash: { toString(): string } | number;
    totalSalesDigital: { toString(): string } | number;
    totalSalesCard: { toString(): string } | number;
    totalExpensesCash: { toString(): string } | number;
    totalExpensesDigital: { toString(): string } | number;
    totalSales: { toString(): string } | number;
    totalExpenses: { toString(): string } | number;
    netProfit: { toString(): string } | number;
  }
>(sh: T) {
  return {
    ...sh,
    initialCash: Number(sh.initialCash),
    expectedCash: sh.expectedCash !== null ? Number(sh.expectedCash) : null,
    actualCash: sh.actualCash !== null ? Number(sh.actualCash) : null,
    difference: sh.difference !== null ? Number(sh.difference) : null,
    baseLeftForNext: sh.baseLeftForNext !== null ? Number(sh.baseLeftForNext) : null,
    withdrawnCash: sh.withdrawnCash !== null ? Number(sh.withdrawnCash) : null,
    totalSalesCash: Number(sh.totalSalesCash),
    totalSalesDigital: Number(sh.totalSalesDigital),
    totalSalesCard: Number(sh.totalSalesCard),
    totalExpensesCash: Number(sh.totalExpensesCash),
    totalExpensesDigital: Number(sh.totalExpensesDigital),
    totalSales: Number(sh.totalSales),
    totalExpenses: Number(sh.totalExpenses),
    netProfit: Number(sh.netProfit),
  };
}

export async function getCashShiftOverview() {
  const activeShift = await prisma.cashShift.findFirst({
    where: { status: "OPEN" },
    orderBy: { openedAt: "desc" },
  });

  let liveData = null;
  let interShiftSummary = null;

  if (activeShift) {
    const totals = await computeShiftTotals({ db: prisma, shift: activeShift });

    liveData = {
      salesCash: totals.salesCash,
      salesDigital: totals.salesDigital,
      salesCard: totals.salesCard,
      totalSales: totals.totalSales,
      salesCount: totals.paidSessions.length,
      salesMesas: totals.salesMesas,
      salesBarra: totals.salesBarra,
      expensesCash: totals.expensesCash,
      expensesDigital: totals.expensesDigital,
      totalExpenses: totals.totalExpenses,
      expensesCount: totals.shiftExpenses.length,
      initialCash: totals.initialCash,
      expectedCash: totals.expectedCash,
      netProfit: totals.netProfit,
      recentSessions: totals.paidSessions.slice(0, 15).map((s) => ({
        ...s,
        closedAt: s.closedAt || s.paidAt,
        total: roundCop(s.total),
        items: s.items.map((it) => ({
          ...it,
          unitPrice: roundCop(it.unitPrice),
          subtotal: roundCop(it.subtotal),
        })),
      })),
      recentExpenses: totals.shiftExpenses.slice(0, 15).map((e) => ({
        ...e,
        amount: roundCop(e.amount),
      })),
    };
  } else {
    const lastClosedShift = await prisma.cashShift.findFirst({
      where: { status: "CLOSED" },
      orderBy: { closedAt: "desc" },
    });

    const sinceDate = lastClosedShift?.closedAt || new Date(0);

    const interSessions = await prisma.tableSession.findMany({
      where: {
        status: { not: "CANCELLED" },
        cashShiftId: null,
        OR: [
          { paidAt: { gte: sinceDate } },
          { paidAt: null, status: "CLOSED", closedAt: { gte: sinceDate } },
        ],
      },
      include: { payment: true },
      orderBy: [{ paidAt: "asc" }, { closedAt: "asc" }],
    });

    let interSalesCash = 0;
    let interSalesDigital = 0;
    let interSalesTotal = 0;

    for (const s of interSessions) {
      const parsed = parseSessionPayment(s);
      interSalesCash = roundCop(interSalesCash + parsed.cash);
      interSalesDigital = roundCop(interSalesDigital + parsed.digital + parsed.card);
      interSalesTotal = roundCop(interSalesTotal + parsed.total);
    }

    const interExpenses = await prisma.expense.findMany({
      where: {
        cashShiftId: null,
        date: { gte: sinceDate },
      },
      orderBy: { date: "asc" },
    });

    let interExpensesCash = 0;
    let interExpensesDigital = 0;
    let interExpensesTotal = 0;

    for (const exp of interExpenses) {
      const amt = roundCop(exp.amount || 0);
      interExpensesTotal = roundCop(interExpensesTotal + amt);
      if (exp.paymentMethod === "CASH") {
        interExpensesCash = roundCop(interExpensesCash + amt);
      } else {
        interExpensesDigital = roundCop(interExpensesDigital + amt);
      }
    }

    const baseLeft = roundCop(lastClosedShift?.baseLeftForNext ?? 0);
    const suggestedInitialCash = Math.max(0, roundCop(baseLeft + interSalesCash - interExpensesCash));

    interShiftSummary = {
      lastClosedShiftId: lastClosedShift?.id || null,
      lastClosedAt: lastClosedShift?.closedAt || null,
      lastClosedBy: lastClosedShift?.closedBy || null,
      baseLeft,
      interSalesCash,
      interSalesDigital,
      interSalesTotal,
      interSalesCount: interSessions.length,
      interExpensesCash,
      interExpensesDigital,
      interExpensesTotal,
      interExpensesCount: interExpenses.length,
      suggestedInitialCash,
    };
  }

  const recentClosedShifts = await prisma.cashShift.findMany({
    where: { status: "CLOSED" },
    take: 20,
    orderBy: { closedAt: "desc" },
    include: {
      expenses: { orderBy: { date: "asc" } },
      _count: { select: { expenses: true } },
    },
  });

  return {
    activeShift: activeShift ? serializeShiftRecord(activeShift) : null,
    liveData,
    interShiftSummary,
    recentClosedShifts: recentClosedShifts.map((sh) => ({
      ...serializeShiftRecord(sh),
      expenses: sh.expenses.map((e) => ({ ...e, amount: Number(e.amount) })),
    })),
  };
}

export async function openCashShift(params: {
  initialCash: number;
  openedByLabel: string;
  notesStr: string;
}) {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('pio_cash_shift_lock'))`;

    const existing = await tx.cashShift.findFirst({
      where: { status: "OPEN" },
    });

    if (existing) {
      return {
        error: `Ya existe un turno de caja abierto iniciado por ${existing.openedBy} el ${formatDateTime(existing.openedAt)}`,
      };
    }

    // No reasignamos los gastos ni ventas inter-turno al nuevo shiftId porque ya fueron
    // descontados/sumados al calcular la base física sugerida de apertura (BACK-02).
    const shift = await tx.cashShift.create({
      data: {
        initialCash: roundCop(params.initialCash),
        openedBy: params.openedByLabel,
        notes: params.notesStr || null,
        status: "OPEN",
      },
    });

    return { shift: serializeShiftRecord(shift) };
  });
}

export async function closeCashShift(params: {
  shiftId: string;
  realCounted: number;
  baseLeft: number;
  closedByLabel: string;
  notesStr: string;
}) {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('pio_cash_shift_lock'))`;

    const shift = await tx.cashShift.findUnique({
      where: { id: params.shiftId },
    });

    if (!shift || shift.status === "CLOSED") {
      return { error: "El turno ya se encuentra cerrado o no existe" };
    }

    const closedAt = new Date();
    const totals = await computeShiftTotals({
      db: tx,
      shift: { ...shift, closedAt },
    });

    // Fijar cashShiftId en sesiones huérfanas pagadas dentro de este turno antes de cerrar
    const orphanIds = totals.paidSessions
      .filter((s) => !s.cashShiftId)
      .map((s) => s.id);
    if (orphanIds.length > 0) {
      await tx.tableSession.updateMany({
        where: { id: { in: orphanIds } },
        data: { cashShiftId: shift.id },
      });
    }

    const realCounted = roundCop(params.realCounted);
    const baseLeft = roundCop(params.baseLeft);
    const withdrawnCash = Math.max(0, roundCop(realCounted - baseLeft));
    const difference = roundCop(realCounted - totals.expectedCash);

    const updatedShift = await tx.cashShift.update({
      where: { id: params.shiftId },
      data: {
        status: "CLOSED",
        closedAt,
        closedBy: params.closedByLabel,
        expectedCash: totals.expectedCash,
        actualCash: realCounted,
        difference,
        baseLeftForNext: baseLeft,
        withdrawnCash,
        totalSalesCash: totals.salesCash,
        totalSalesDigital: totals.salesDigital,
        totalSalesCard: totals.salesCard,
        totalExpensesCash: totals.expensesCash,
        totalExpensesDigital: totals.expensesDigital,
        totalSales: totals.totalSales,
        totalExpenses: totals.totalExpenses,
        netProfit: totals.netProfit,
        notes: params.notesStr || shift.notes,
      },
      include: { expenses: true },
    });

    return {
      updatedShift: {
        ...serializeShiftRecord(updatedShift),
        expenses: updatedShift.expenses.map((e) => ({ ...e, amount: roundCop(e.amount) })),
      },
      baseLeft,
      withdrawnCash,
      difference,
    };
  });
}

export async function generateAccountingReport(params: {
  period: string;
  targetDateStr?: string | null;
  startParam?: string | null;
  endParam?: string | null;
}) {
  const { startDate, endDate } =
    params.period === "day"
      ? getBogotaDayBounds(params.targetDateStr || undefined)
      : getBogotaPeriodBounds(
          params.period,
          params.targetDateStr,
          params.startParam,
          params.endParam
        );

  const [sessions, expenses, shifts] = await Promise.all([
    prisma.tableSession.findMany({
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
        items: { where: { status: { not: "CANCELLED" } } },
        payment: true,
      },
      orderBy: [{ paidAt: "asc" }, { closedAt: "asc" }],
    }),
    prisma.expense.findMany({
      where: { date: { gte: startDate, lte: endDate } },
      orderBy: { date: "asc" },
    }),
    prisma.cashShift.findMany({
      where: {
        status: "CLOSED",
        closedAt: { gte: startDate, lte: endDate },
      },
      orderBy: { closedAt: "desc" },
    }),
  ]);

  let totalSales = 0;
  let salesCash = 0;
  let salesDigital = 0;
  let salesCard = 0;
  let salesMesas = 0;
  let salesBarra = 0;

  const dishCounts: Record<string, { name: string; quantity: number; revenue: number }> = {};

  for (const s of sessions) {
    const parsed = parseSessionPayment(s);
    totalSales = roundCop(totalSales + parsed.total);
    salesCash = roundCop(salesCash + parsed.cash);
    salesDigital = roundCop(salesDigital + parsed.digital);
    salesCard = roundCop(salesCard + parsed.card);

    if (s.tableNumber.startsWith("BARRA")) {
      salesBarra = roundCop(salesBarra + parsed.total);
    } else {
      salesMesas = roundCop(salesMesas + parsed.total);
    }

    for (const it of s.items) {
      if (it.isSystemNotification || it.dishName.startsWith("🔔 Llamado de Mesero")) {
        continue;
      }
      if (!dishCounts[it.dishName]) {
        dishCounts[it.dishName] = { name: it.dishName, quantity: 0, revenue: 0 };
      }
      dishCounts[it.dishName].quantity += Number(it.quantity || 1);
      dishCounts[it.dishName].revenue = roundCop(
        dishCounts[it.dishName].revenue + Number(it.subtotal || 0)
      );
    }
  }

  const topDishes = Object.values(dishCounts)
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 5);

  let totalExpenses = 0;
  let expensesCash = 0;
  let expensesDigital = 0;
  const expenseByCategory: Record<
    string,
    { category: string; label: string; amount: number; count: number }
  > = {};

  for (const cat of Object.keys(EXPENSE_CATEGORIES)) {
    expenseByCategory[cat] = {
      category: cat,
      label: EXPENSE_CATEGORIES[cat].label,
      amount: 0,
      count: 0,
    };
  }

  for (const e of expenses) {
    const amt = roundCop(e.amount || 0);
    totalExpenses = roundCop(totalExpenses + amt);
    if (e.paymentMethod === "CASH") {
      expensesCash = roundCop(expensesCash + amt);
    } else {
      expensesDigital = roundCop(expensesDigital + amt);
    }

    const catKey = e.category || "VARIOS";
    if (!expenseByCategory[catKey]) {
      expenseByCategory[catKey] = {
        category: catKey,
        label: EXPENSE_CATEGORIES[catKey]?.label || catKey,
        amount: 0,
        count: 0,
      };
    }
    expenseByCategory[catKey].amount = roundCop(expenseByCategory[catKey].amount + amt);
    expenseByCategory[catKey].count += 1;
  }

  const netProfit = roundCop(totalSales - totalExpenses);
  const averageTicket = sessions.length > 0 ? Math.round(totalSales / sessions.length) : 0;

  const periodLabel =
    params.period === "custom"
      ? `Personalizado: ${formatDate(startDate)} al ${formatDate(endDate)}`
      : params.period === "day"
      ? `Día: ${formatDate(startDate)}`
      : params.period === "week"
      ? `Semana: ${formatDate(startDate)} al ${formatDate(endDate)}`
      : params.period === "month"
      ? `Mes: ${formatBogotaMonthYear(startDate)}`
      : `Año: ${getBogotaYear(startDate)}`;

  return {
    period: params.period,
    periodLabel,
    startDate: startDate.toISOString(),
    endDate: endDate.toISOString(),
    summary: {
      totalSales,
      totalExpenses,
      netProfit,
      averageTicket,
      ordersCount: sessions.length,
      expensesCount: expenses.length,
      shiftsCount: shifts.length,
    },
    salesBreakdown: {
      cash: salesCash,
      digital: salesDigital,
      card: salesCard,
      mesas: salesMesas,
      barra: salesBarra,
    },
    expensesBreakdown: {
      cash: expensesCash,
      digital: expensesDigital,
      byCategory: Object.values(expenseByCategory).filter((c) => c.amount > 0),
    },
    topDishes,
    recentShifts: shifts.slice(0, 8).map(serializeShiftRecord),
    recentExpenses: expenses
      .slice(-10)
      .reverse()
      .map((e) => ({ ...e, amount: Number(e.amount) })),
  };
}

export async function listExpenses(params: {
  period?: string | null;
  targetDateStr?: string | null;
  startParam?: string | null;
  endParam?: string | null;
  shiftId?: string | null;
  category?: string | null;
  limitParam?: string | null;
}) {
  const where: {
    cashShiftId?: string;
    category?: string;
    date?: { gte: Date; lte: Date };
  } = {};
  if (params.shiftId) where.cashShiftId = params.shiftId;
  if (params.category && params.category !== "ALL") where.category = params.category;

  let periodBounds: { startDate: Date; endDate: Date } | null = null;
  if (params.period) {
    periodBounds = getBogotaPeriodBounds(
      params.period,
      params.targetDateStr,
      params.startParam,
      params.endParam
    );
    where.date = {
      gte: periodBounds.startDate,
      lte: periodBounds.endDate,
    };
  }

  let takeLimit: number | undefined = params.period ? undefined : 100;
  if (params.limitParam !== null && params.limitParam !== undefined) {
    const parsedLimit = parseInt(params.limitParam, 10);
    if (Number.isFinite(parsedLimit) && parsedLimit > 0) {
      takeLimit = Math.min(500, parsedLimit);
    }
  }

  const expenses = await prisma.expense.findMany({
    where,
    orderBy: { date: "desc" },
    ...(takeLimit ? { take: takeLimit } : {}),
    include: {
      cashShift: {
        select: { id: true, status: true, openedBy: true },
      },
    },
  });

  let totalAmount = 0;
  let totalCash = 0;
  let totalTransfer = 0;
  const serializedExpenses = expenses.map((exp) => {
    const amt = Number(exp.amount) || 0;
    totalAmount += amt;
    if (exp.paymentMethod === "CASH") {
      totalCash += amt;
    } else {
      totalTransfer += amt;
    }
    return { ...exp, amount: amt };
  });

  return {
    data: serializedExpenses,
    summary: {
      totalAmount,
      totalCash,
      totalTransfer,
      count: serializedExpenses.length,
    },
    periodBounds: periodBounds
      ? {
          startDate: periodBounds.startDate.toISOString(),
          endDate: periodBounds.endDate.toISOString(),
        }
      : null,
  };
}

export async function createExpenseRecord(params: {
  category: string;
  description: string;
  amount: number;
  paymentMethod: "CASH" | "TRANSFER";
  responsible: string;
  receiptNumber: string | null;
  date: Date;
}) {
  const expense = await prisma.$transaction(async (tx) => {
    const activeShift = await tx.cashShift.findFirst({
      where: { status: "OPEN" },
      orderBy: { openedAt: "desc" },
    });

    return tx.expense.create({
      data: {
        category: params.category,
        description: params.description,
        amount: params.amount,
        paymentMethod: params.paymentMethod,
        responsible: params.responsible,
        receiptNumber: params.receiptNumber,
        date: params.date,
        cashShiftId: activeShift ? activeShift.id : null,
      },
    });
  });

  return { ...expense, amount: Number(expense.amount) };
}

export async function deleteExpenseRecord(params: {
  id: string;
  actorName: string;
  isSuperAdmin: boolean;
}) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.expense.findUnique({
      where: { id: params.id },
      include: { cashShift: { select: { status: true } } },
    });

    if (!existing) {
      return { error: "Gasto no encontrado", status: 404 as const };
    }

    if (existing.cashShift?.status === "CLOSED" && !params.isSuperAdmin) {
      return {
        error:
          "No puedes eliminar un gasto perteneciente a un turno ya liquidado. Solicita al Super Admin.",
        status: 403 as const,
      };
    }

    await tx.expense.delete({ where: { id: params.id } });

    await tx.auditLog.create({
      data: {
        action: "DELETE_EXPENSE",
        description: `Eliminación de gasto "${existing.description}" ($${Number(existing.amount).toLocaleString()})`,
        reason: "Eliminación desde Libro de Gastos",
        approvedBy: params.actorName,
        targetId: params.id,
        targetType: "EXPENSE",
        previousData: JSON.stringify({
          description: existing.description,
          amount: Number(existing.amount),
          category: existing.category,
          paymentMethod: existing.paymentMethod,
        }),
      },
    });

    return { status: 200 as const };
  });
}

export { buildPaymentBreakdown };
