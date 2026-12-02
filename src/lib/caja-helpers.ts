/**
 * Utilidades para cálculo de ventas, métodos de pago y arqueo de caja
 */

export type NumericValue = number | { toString(): string };

/** Redondea montos en COP al entero más cercano evitando ruido de punto flotante IEEE-754. */
export function roundCop(value: NumericValue | null | undefined): number {
  if (value === null || value === undefined) return 0;
  const num = Number(value);
  return Number.isFinite(num) ? Math.round(num) : 0;
}

export interface SessionPaymentRecord {
  method: string;
  cashAmount: NumericValue;
  digitalAmount: NumericValue;
  cardAmount: NumericValue;
  cashPaid?: NumericValue | null;
  cashChange?: NumericValue | null;
}

export interface ParsedPayment {
  method: "CASH" | "NEQUI" | "CARD" | "MIXED";
  cash: number;
  digital: number;
  card: number;
  total: number;
}

/**
 * Construye el desglose estructurado de un pago a partir de los parámetros oficiales.
 */
export function buildPaymentBreakdown(params: {
  paymentMethod?: string | null;
  total: number;
  mixedCash?: number | string | null;
  mixedTransfer?: number | string | null;
  cashPaidAmount?: number | string | null;
  cashChange?: number | string | null;
}): {
  method: "CASH" | "NEQUI" | "CARD" | "MIXED";
  cashAmount: number;
  digitalAmount: number;
  cardAmount: number;
  cashPaid: number | null;
  cashChange: number | null;
} {
  const total = Math.max(0, roundCop(params.total));
  const rawMethod = String(params.paymentMethod || "CASH").toUpperCase();

  if (rawMethod === "NEQUI" || rawMethod === "DAVIPLATA" || rawMethod === "TRANSFER") {
    return {
      method: "NEQUI",
      cashAmount: 0,
      digitalAmount: total,
      cardAmount: 0,
      cashPaid: null,
      cashChange: null,
    };
  }

  if (rawMethod === "CARD" || rawMethod === "DATAFONO") {
    return {
      method: "CARD",
      cashAmount: 0,
      digitalAmount: 0,
      cardAmount: total,
      cashPaid: null,
      cashChange: null,
    };
  }

  if (rawMethod === "MIXED") {
    const rawCash = Number(params.mixedCash);
    const rawDigital = Number(params.mixedTransfer);
    let cashAmount: number;
    let digitalAmount: number;

    if (Number.isFinite(rawCash) && rawCash >= 0) {
      cashAmount = Math.min(total, roundCop(rawCash));
      digitalAmount = Math.max(0, roundCop(total - cashAmount));
    } else if (Number.isFinite(rawDigital) && rawDigital >= 0) {
      digitalAmount = Math.min(total, roundCop(rawDigital));
      cashAmount = Math.max(0, roundCop(total - digitalAmount));
    } else {
      cashAmount = Math.floor(total / 2);
      digitalAmount = Math.max(0, roundCop(total - cashAmount));
    }

    const paid = Number(params.cashPaidAmount);
    const change = Number(params.cashChange);
    return {
      method: "MIXED",
      cashAmount,
      digitalAmount,
      cardAmount: 0,
      cashPaid: Number.isFinite(paid) && paid >= 0 ? roundCop(paid) : null,
      cashChange: Number.isFinite(change) && change >= 0 ? roundCop(change) : null,
    };
  }

  const paid = Number(params.cashPaidAmount);
  const change = Number(params.cashChange);
  return {
    method: "CASH",
    cashAmount: total,
    digitalAmount: 0,
    cardAmount: 0,
    cashPaid: Number.isFinite(paid) && paid >= 0 ? roundCop(paid) : null,
    cashChange: Number.isFinite(change) && change >= 0 ? roundCop(change) : null,
  };
}

/**
 * Lee los montos de pago priorizando la tabla normalizada `SessionPayment`.
 * Si la sesión histórica aún no tiene `payment`, usa el parser retroactivo sobre `closedBy`.
 */
export function parseSessionPayment(session: {
  total: NumericValue;
  closedBy?: string | null;
  payment?: SessionPaymentRecord | null;
}): ParsedPayment {
  const total = Number(session.total || 0);

  if (session.payment) {
    const m = String(session.payment.method || "CASH").toUpperCase();
    const method: ParsedPayment["method"] =
      m === "NEQUI" || m === "CARD" || m === "MIXED" ? m : "CASH";
    return {
      method,
      cash: Number(session.payment.cashAmount || 0),
      digital: Number(session.payment.digitalAmount || 0),
      card: Number(session.payment.cardAmount || 0),
      total,
    };
  }

  // Fallback retroactivo únicamente para registros históricos sin fila en session_payments
  const desc = session.closedBy || "";

  if (desc.includes("Pago Mixto")) {
    const cashMatch = desc.match(/Efectivo:\s*\$([0-9.,]+)/i);
    const nequiMatch = desc.match(/Nequi:\s*\$([0-9.,]+)/i);

    const cashVal = cashMatch
      ? Number(cashMatch[1].replace(/\./g, "").replace(/,/g, ""))
      : Math.floor(total / 2);
    const digitalVal = nequiMatch
      ? Number(nequiMatch[1].replace(/\./g, "").replace(/,/g, ""))
      : total - cashVal;

    return {
      method: "MIXED",
      cash: isNaN(cashVal) ? Math.floor(total / 2) : cashVal,
      digital: isNaN(digitalVal) ? Math.ceil(total / 2) : digitalVal,
      card: 0,
      total,
    };
  }

  if (desc.includes("Nequi") || desc.includes("Daviplata")) {
    return { method: "NEQUI", cash: 0, digital: total, card: 0, total };
  }

  if (
    desc.includes("Tarjeta") ||
    desc.includes("Datáfono") ||
    desc.includes("Datafono") ||
    desc.includes("CARD")
  ) {
    return { method: "CARD", cash: 0, digital: 0, card: total, total };
  }

  return { method: "CASH", cash: total, digital: 0, card: 0, total };
}

export const EXPENSE_CATEGORIES: Record<
  string,
  { label: string; icon: string; color: string; badgeBg: string }
> = {
  POLLO_CARNES: {
    label: "Pollo & Carnes",
    icon: "🍗",
    color: "text-amber-400",
    badgeBg: "bg-amber-950/60 border-amber-600/40",
  },
  CARBON_GAS: {
    label: "Carbón, Leña & Gas",
    icon: "🔥",
    color: "text-orange-400",
    badgeBg: "bg-orange-950/60 border-orange-600/40",
  },
  VERDURAS_PLAZA: {
    label: "Verduras & Plaza",
    icon: "🥔",
    color: "text-emerald-400",
    badgeBg: "bg-emerald-950/60 border-emerald-600/40",
  },
  EMPAQUES_DESECHABLES: {
    label: "Empaques & Desechables",
    icon: "📦",
    color: "text-cyan-400",
    badgeBg: "bg-cyan-950/60 border-cyan-600/40",
  },
  SERVICIOS_MANTENIMIENTO: {
    label: "Servicios & Mantenimiento",
    icon: "💡",
    color: "text-indigo-400",
    badgeBg: "bg-indigo-950/60 border-indigo-600/40",
  },
  PERSONAL_ADELANTOS: {
    label: "Personal & Adelantos",
    icon: "👥",
    color: "text-purple-400",
    badgeBg: "bg-purple-950/60 border-purple-600/40",
  },
  VARIOS: {
    label: "Otros Gastos Varios",
    icon: "🏷️",
    color: "text-gray-400",
    badgeBg: "bg-gray-800/80 border-gray-700",
  },
};
