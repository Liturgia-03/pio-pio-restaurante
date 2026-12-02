import { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { buildPaymentBreakdown, roundCop } from "@/lib/caja-helpers";
import { getBogotaDayBounds } from "@/lib/formatters";

export interface RawBarraItemInput {
  dishId?: string;
  dishName?: string;
  portionLabel?: string | null;
  quantity?: unknown;
  notes?: string | null;
}

/**
 * Calcula el siguiente consecutivo diario para tickets de Barra sin colisiones por borrados.
 */
async function getNextBarraSequence(
  db: Prisma.TransactionClient | typeof prisma,
  todayStart: Date,
  todayEnd: Date
): Promise<{ nextSeq: number; countToday: number }> {
  const sessionsToday = await db.tableSession.findMany({
    where: {
      tableNumber: { startsWith: "BARRA" },
      createdAt: { gte: todayStart, lte: todayEnd },
    },
    select: { tableNumber: true },
  });

  let maxSeq = 0;
  for (const s of sessionsToday) {
    const match = s.tableNumber.match(/#(\d+)/);
    if (match) {
      const seq = parseInt(match[1], 10);
      if (Number.isFinite(seq) && seq > maxSeq) {
        maxSeq = seq;
      }
    }
  }

  return {
    nextSeq: Math.max(maxSeq, sessionsToday.length) + 1,
    countToday: sessionsToday.length,
  };
}

export async function getActiveBarraOrders() {
  const { startDate: todayStart, endDate: todayEnd } = getBogotaDayBounds();

  const [activeOrders, seqInfo] = await Promise.all([
    prisma.tableSession.findMany({
      where: {
        tableNumber: { startsWith: "BARRA" },
        status: { notIn: ["CLOSED", "CANCELLED"] },
      },
      include: {
        items: {
          where: { status: { not: "CANCELLED" } },
          orderBy: { createdAt: "asc" },
        },
        payment: true,
      },
      orderBy: { createdAt: "asc" },
    }),
    getNextBarraSequence(prisma, todayStart, todayEnd),
  ]);

  const nextTicketNumber = `#${String(seqInfo.nextSeq).padStart(2, "0")}`;

  return {
    activeOrders: activeOrders.map((o) => ({
      ...o,
      total: Number(o.total),
      items: o.items.map((it) => ({
        ...it,
        unitPrice: Number(it.unitPrice),
        subtotal: Number(it.subtotal),
      })),
    })),
    countToday: seqInfo.countToday,
    nextTicketNumber,
  };
}

export async function createBarraOrder(params: {
  customerName: string;
  destination: string;
  rawItems: RawBarraItemInput[];
  paymentTiming: string;
  paymentMethod: string;
  cashPaidAmount?: number | string | null;
  cashChange?: number | string | null;
  mixedCash?: number | string | null;
  mixedTransfer?: number | string | null;
  isDeliveredImmediately: boolean;
  actorName: string;
}) {
  const { startDate: todayStart, endDate: todayEnd } = getBogotaDayBounds();
  const clientLabel = params.customerName.trim() || "Cliente Mostrador";
  const destLabel = params.destination === "LLEVAR" ? "Para Llevar" : "Consumo en Barra";

  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('pio_barra_daily_seq'))`;

    const dishIds = params.rawItems.map((i) => i.dishId).filter((v): v is string => Boolean(v));
    const dishNames = params.rawItems.map((i) => i.dishName).filter((v): v is string => Boolean(v));

    const dbDishes = await tx.dish.findMany({
      where: {
        OR: [
          ...(dishIds.length > 0 ? [{ id: { in: dishIds } }] : []),
          ...(dishNames.length > 0 ? [{ name: { in: dishNames } }] : []),
        ],
      },
      include: { portions: true },
    });

    const byId = new Map(dbDishes.map((d) => [d.id, d]));
    const byName = new Map(dbDishes.map((d) => [d.name, d]));

    const verifiedItems = params.rawItems.map((item) => {
      const dish =
        (item.dishId ? byId.get(item.dishId) : undefined) ||
        (item.dishName ? byName.get(item.dishName) : undefined);

      if (!dish) {
        throw new Error("DISH_NOT_FOUND");
      }

      const portionLabel = item.portionLabel ? String(item.portionLabel).trim() : null;
      let officialPrice =
        dish.discountPrice !== null &&
        dish.discountPrice !== undefined &&
        Number(dish.discountPrice) > 0
          ? Number(dish.discountPrice)
          : Number(dish.basePrice);

      if (portionLabel) {
        const portion = dish.portions.find((p) => p.label === portionLabel);
        if (!portion) {
          throw new Error(`PORTION_NOT_FOUND:${dish.name}`);
        }
        officialPrice = Number(portion.price);
      }

      const quantity = Number(item.quantity ?? 1);
      return {
        dishId: dish.id,
        dishName: dish.name,
        portionLabel,
        unitPrice: officialPrice,
        quantity,
        subtotal: officialPrice * quantity,
        notes: item.notes ? String(item.notes).slice(0, 250) : null,
      };
    });

    const totalAmount = roundCop(verifiedItems.reduce((acc, it) => acc + it.subtotal, 0));

    const { nextSeq } = await getNextBarraSequence(tx, todayStart, todayEnd);

    const ticketNumber = `#${String(nextSeq).padStart(2, "0")}`;
    const tableIdentifier = `BARRA ${ticketNumber}`;

    const breakdown = buildPaymentBreakdown({
      paymentMethod: params.paymentMethod,
      total: totalAmount,
      mixedCash: params.mixedCash,
      mixedTransfer: params.mixedTransfer,
      cashPaidAmount: params.cashPaidAmount,
      cashChange: params.cashChange,
    });

    let paymentDesc = "Efectivo";
    if (breakdown.method === "CASH") {
      paymentDesc = `Efectivo${
        breakdown.cashPaid
          ? ` (Paga: $${breakdown.cashPaid.toLocaleString()}, Cambio: $${Number(breakdown.cashChange || 0).toLocaleString()})`
          : ""
      }`;
    } else if (breakdown.method === "NEQUI") {
      paymentDesc = "Nequi/Daviplata";
    } else if (breakdown.method === "CARD") {
      paymentDesc = "Datáfono/Tarjeta";
    } else if (breakdown.method === "MIXED") {
      const changeStr =
        breakdown.cashChange && breakdown.cashChange > 0
          ? `, Cambio: $${breakdown.cashChange.toLocaleString()}`
          : "";
      paymentDesc = `Pago Mixto (Efectivo: $${breakdown.cashAmount.toLocaleString()}${changeStr} + Nequi: $${breakdown.digitalAmount.toLocaleString()})`;
    }

    const now = new Date();
    const isPaid = params.paymentTiming === "NOW";
    const activeShift = isPaid
      ? await tx.cashShift.findFirst({
          where: { status: "OPEN" },
          orderBy: { openedAt: "desc" },
          select: { id: true },
        })
      : null;

    if (isPaid && params.isDeliveredImmediately) {
      const session = await tx.tableSession.create({
        data: {
          tableNumber: tableIdentifier,
          status: "CLOSED",
          total: totalAmount,
          deliveredAt: now,
          paidAt: now,
          closedAt: now,
          cashShiftId: activeShift ? activeShift.id : null,
          closedBy: `${params.actorName} en Barra [${destLabel}] • ${clientLabel} • ${paymentDesc}`,
          items: {
            create: verifiedItems.map((it) => ({
              dishId: it.dishId,
              dishName: it.dishName,
              portionLabel: it.portionLabel,
              unitPrice: it.unitPrice,
              quantity: it.quantity,
              subtotal: it.subtotal,
              notes: it.notes ? `${destLabel} • ${it.notes}` : destLabel,
              addedBy: "ADMIN_CASHIER",
              addedByName: "Barra Mostrador",
              deliveredAt: now,
            })),
          },
          payment: {
            create: {
              method: breakdown.method,
              cashAmount: breakdown.cashAmount,
              digitalAmount: breakdown.digitalAmount,
              cardAmount: breakdown.cardAmount,
              cashPaid: breakdown.cashPaid,
              cashChange: breakdown.cashChange,
            },
          },
        },
        include: { items: true, payment: true },
      });

      return { session, ticketNumber, isDelivered: true, isPaid: true };
    }

    const paymentTag = isPaid ? `PAGADO [${paymentDesc}]` : "PENDIENTE DE PAGO";

    const session = await tx.tableSession.create({
      data: {
        tableNumber: tableIdentifier,
        status: "OPEN",
        total: totalAmount,
        deliveredAt: null,
        paidAt: isPaid ? now : null,
        cashShiftId: isPaid && activeShift ? activeShift.id : null,
        closedBy: isPaid ? `PAGADO_PREVIO: ${paymentDesc}` : "PENDIENTE_PAGO",
        items: {
          create: verifiedItems.map((it) => ({
            dishId: it.dishId,
            dishName: it.dishName,
            portionLabel: it.portionLabel,
            unitPrice: it.unitPrice,
            quantity: it.quantity,
            subtotal: it.subtotal,
            notes: it.notes
              ? `${destLabel} • ${clientLabel} • ${paymentTag} • ${it.notes}`
              : `${destLabel} • ${clientLabel} • ${paymentTag}`,
            addedBy: "ADMIN_CASHIER",
            addedByName: "Barra Mostrador",
          })),
        },
        ...(isPaid
          ? {
              payment: {
                create: {
                  method: breakdown.method,
                  cashAmount: breakdown.cashAmount,
                  digitalAmount: breakdown.digitalAmount,
                  cardAmount: breakdown.cardAmount,
                  cashPaid: breakdown.cashPaid,
                  cashChange: breakdown.cashChange,
                },
              },
            }
          : {}),
      },
      include: { items: true, payment: true },
    });

    return { session, ticketNumber, isDelivered: false, isPaid };
  });
}
