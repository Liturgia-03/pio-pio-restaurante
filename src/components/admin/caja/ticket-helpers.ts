import { formatPrice, formatDateTime } from "@/lib/formatters";
import { EXPENSE_CATEGORIES } from "@/lib/caja-helpers";
import type { CashShiftData, ExpenseItem } from "./types";

export function resolveShiftExpenses(
  shift: CashShiftData,
  expensesList: ExpenseItem[]
): ExpenseItem[] {
  if (shift.expenses && shift.expenses.length > 0) {
    return shift.expenses;
  }
  return expensesList.filter((e) => {
    if (e.cashShiftId && e.cashShiftId === shift.id) return true;
    const expTime = new Date(e.date).getTime();
    const openTime = new Date(shift.openedAt).getTime();
    const closeTime = shift.closedAt ? new Date(shift.closedAt).getTime() : Date.now();
    return expTime >= openTime && expTime <= closeTime;
  });
}

export function buildShiftTicketText(
  shift: CashShiftData,
  expensesList: ExpenseItem[]
): string {
  const expenses = resolveShiftExpenses(shift, expensesList);
  const closeDateStr = shift.closedAt
    ? formatDateTime(shift.closedAt)
    : formatDateTime(new Date());
  const openDateStr = formatDateTime(shift.openedAt);

  const diffVal = shift.difference || 0;
  const diffStr =
    diffVal === 0
      ? "$ 0 (CUADRE EXACTO)"
      : diffVal > 0
      ? `+${formatPrice(diffVal)} (SOBRANTE)`
      : `-${formatPrice(Math.abs(diffVal))} (FALTANTE)`;

  let text = `================================\n`;
  text += `  PÍO PÍO ASADERO & RESTAURANTE  \n`;
  text += ` COMPROBANTE DE CIERRE Y LIQUIDACIÓN\n`;
  text += `================================\n`;
  text += `Apertura:     ${openDateStr}\n`;
  text += `Cierre:       ${closeDateStr}\n`;
  text += `Apertura por: ${shift.openedBy}\n`;
  text += `Cierre por:   ${shift.closedBy || shift.openedBy}\n`;
  text += `--------------------------------\n`;
  text += `RESUMEN DE VENTAS E INGRESOS:\n`;
  text += `• Base Inicial:        ${formatPrice(shift.initialCash)}\n`;
  text += `• Ventas en Efectivo:  ${formatPrice(shift.totalSalesCash)}\n`;
  text += `• Ventas Nequi/Dig.:   ${formatPrice(shift.totalSalesDigital)}\n`;
  text += `• Ventas Tarjeta:      ${formatPrice(shift.totalSalesCard)}\n`;
  text += `--------------------------------\n`;
  text += `VENTAS TOTALES:        ${formatPrice(shift.totalSales)}\n`;
  text += `--------------------------------\n`;
  text += `DETALLE DE GASTOS (${expenses.length}):\n`;

  if (expenses.length > 0) {
    expenses.forEach((exp, idx) => {
      const catInfo = EXPENSE_CATEGORIES[exp.category];
      const method = exp.paymentMethod === "CASH" ? "Efectivo" : "Nequi/Transf.";
      text += `${idx + 1}. ${exp.description}\n`;
      text += `   -${formatPrice(exp.amount)} [${catInfo?.label || exp.category} • ${method}]`;
      if (exp.responsible) text += ` (Resp: ${exp.responsible})`;
      text += `\n`;
    });
  } else {
    text += `(Sin egresos registrados en este turno)\n`;
  }

  text += `--------------------------------\n`;
  text += `• Gastos Efectivo:    -${formatPrice(shift.totalExpensesCash)}\n`;
  text += `• Gastos Digital:     -${formatPrice(shift.totalExpensesDigital)}\n`;
  text += `GASTOS TOTALES:       -${formatPrice(shift.totalExpenses)}\n`;
  text += `--------------------------------\n`;
  text += `ARQUEO DE CAJA FÍSICA:\n`;
  text += `• Efectivo Esperado:   ${formatPrice(shift.expectedCash || 0)}\n`;
  text += `• Efectivo Contado:    ${formatPrice(shift.actualCash || 0)}\n`;
  text += `--------------------------------\n`;
  text += `DIFERENCIA:            ${diffStr}\n`;
  text += `• Base Dejada en Caja: ${formatPrice(shift.baseLeftForNext || 0)}\n`;
  text += `• Efectivo Retirado:   ${formatPrice(
    shift.withdrawnCash ?? Math.max(0, (shift.actualCash || 0) - (shift.baseLeftForNext || 0))
  )}\n`;
  text += `UTILIDAD NETA TURNO:   ${formatPrice(shift.netProfit)}\n`;
  if (shift.notes) {
    text += `--------------------------------\n`;
    text += `Observaciones: ${shift.notes}\n`;
  }
  text += `================================\n`;
  text += `*** Sistema Pío Pío POS ***\n`;

  return text;
}
