import { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { buildPaymentBreakdown, roundCop } from "@/lib/caja-helpers";
import { getBogotaDayBounds } from "@/lib/formatters";

export interface RawOrderItemInput {
  dishId?: string;
  dishName?: string;
  portionLabel?: string | null;
  quantity?: unknown;
  notes?: string | null;
}

export async function getTablesOverviewState() {
  let dbTables = await prisma.restaurantTable.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { number: "asc" }],
  });

  if (dbTables.length === 0) {
    const settings = await prisma.restaurantSettings.findUnique({
      where: { id: "default" },
      select: { totalTables: true },
    });
    const totalTablesCount = settings?.totalTables || 15;

    const initialTables = [];
    for (let i = 1; i <= totalTablesCount; i++) {
      initialTables.push({
        number: String(i),
        sortOrder: i,
        isActive: true,
      });
    }
    await prisma.restaurantTable.createMany({
      data: initialTables,
      skipDuplicates: true,
    });

    dbTables = await prisma.restaurantTable.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { number: "asc" }],
    });
  }

  const totalTablesCount = dbTables.length;

  const activeSessions = await prisma.tableSession.findMany({
    where: {
      status: { notIn: ["CLOSED", "CANCELLED"] },
    },
    include: {
      waiter: {
        select: { id: true, name: true, isActive: true },
      },
      items: {
        orderBy: { createdAt: "asc" },
      },
    },
  });

  const sessionByTable = new Map<string, (typeof activeSessions)[number]>();
  for (const s of activeSessions) {
    if (!sessionByTable.has(s.tableNumber)) {
      sessionByTable.set(s.tableNumber, s);
    } else {
      const existing = sessionByTable.get(s.tableNumber)!;
      existing.items = [...existing.items, ...s.items];
      const computedSum = existing.items
        .filter((i) => i.status !== "CANCELLED")
        .reduce((acc, it) => acc + Number(it.subtotal), 0);
      existing.total = new Prisma.Decimal(computedSum);
    }
  }

  const tables = [];
  for (const t of dbTables) {
    const tableNumberStr = t.number;
    const session = sessionByTable.get(tableNumberStr) || null;
    const minutesOpen = session?.createdAt
      ? Math.max(0, Math.floor((Date.now() - new Date(session.createdAt).getTime()) / 60000))
      : null;

    let hasPendingDelivery = false;
    let deliveryState: "PENDING_INITIAL" | "PENDING_ADDITION" | "ALL_DELIVERED" | "NONE" = "NONE";
    let pendingWaitMinutes = 0;
    let isOverdue = false;

    if (session) {
      const confirmedItems = (session.items || []).filter(
        (it) => it.status !== "PENDING_CONFIRMATION" && it.status !== "CANCELLED"
      );
      const pendingDeliveryItems = confirmedItems.filter((it) => !it.deliveredAt);
      const hasDeliveredItems = confirmedItems.some((it) => it.deliveredAt);

      hasPendingDelivery = pendingDeliveryItems.length > 0;
      if (confirmedItems.length > 0) {
        if (!hasPendingDelivery) {
          deliveryState = "ALL_DELIVERED";
        } else if (hasDeliveredItems) {
          deliveryState = "PENDING_ADDITION";
        } else {
          deliveryState = "PENDING_INITIAL";
        }
      }

      if (pendingDeliveryItems.length > 0) {
        const earliestPendingTime = Math.min(
          ...pendingDeliveryItems.map((it) => new Date(it.createdAt).getTime())
        );
        pendingWaitMinutes = Math.max(0, Math.floor((Date.now() - earliestPendingTime) / 60000));
      }
      isOverdue = pendingWaitMinutes >= 5;
    }

    tables.push({
      id: t.id,
      tableNumber: tableNumberStr,
      label: t.label,
      status: session ? session.status : "FREE",
      minutesOpen,
      hasPendingDelivery,
      deliveryState,
      pendingWaitMinutes,
      isOverdue,
      session: session
        ? {
            ...session,
            total: Number(session.total),
            hasPendingDelivery,
            deliveryState,
            pendingWaitMinutes,
            isOverdue,
            items: session.items.map((item) => ({
              ...item,
              unitPrice: Number(item.unitPrice),
              subtotal: Number(item.subtotal),
            })),
          }
        : null,
    });
  }

  const { startDate: startOfToday } = getBogotaDayBounds();

  const closedSessionsRaw = await prisma.tableSession.findMany({
    where: {
      status: { in: ["CLOSED", "CANCELLED"] },
      closedAt: { gte: startOfToday },
    },
    include: {
      waiter: { select: { id: true, name: true } },
      items: { where: { status: { not: "CANCELLED" } } },
      payment: true,
    },
    orderBy: { closedAt: "desc" },
    take: 50,
  });

  const closedSessionsToday = closedSessionsRaw.map((s) => ({
    ...s,
    total: Number(s.total),
    items: s.items.map((item) => ({
      ...item,
      unitPrice: Number(item.unitPrice),
      subtotal: Number(item.subtotal),
    })),
  }));

  const counts = {
    open: tables.filter((t) => t.status === "OPEN").length,
    pending: tables.filter((t) => t.status === "PENDING_CONFIRMATION").length,
    billRequested: tables.filter((t) => t.status === "BILL_REQUESTED").length,
    free: tables.filter((t) => t.status === "FREE").length,
    pendingDelivery: tables.filter((t) => t.hasPendingDelivery).length,
  };

  return {
    totalTables: totalTablesCount,
    tables,
    counts,
    activeSessionsCount: activeSessions.length,
    pendingQRSessionsCount: counts.pending,
    billRequestedCount: counts.billRequested,
    todaySessions: closedSessionsToday,
    closedSessionsToday,
  };
}

export async function createOrAppendTableOrder(params: {
  normalizedTable: string;
  rawItems: RawOrderItemInput[];
  addedBy: "CUSTOMER_QR" | "WAITER" | "ADMIN_CASHIER";
  addedByName: string;
  waiterId: string | null;
}) {
  const dishIds = params.rawItems.map((i) => String(i.dishId));
  let attempts = 0;
  const maxAttempts = 3;
  let result: { sessionId: string; roundNumber: number } | null = null;
  let lastError: unknown = null;

  while (attempts < maxAttempts) {
    attempts++;
    try {
      result = await prisma.$transaction(
        async (tx) => {
          const lockKey = `pio_table_${params.normalizedTable}`;
          await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`;

          const tableExists = await tx.restaurantTable.findFirst({
            where: { number: params.normalizedTable, isActive: true },
            select: { id: true },
          });
          if (!tableExists) {
            throw new Error("TABLE_NOT_FOUND");
          }

          const officialDishes = await tx.dish.findMany({
            where: { id: { in: dishIds } },
            include: { portions: true },
          });
          const dishMap = new Map(officialDishes.map((d) => [d.id, d]));

          const verifiedItems = params.rawItems.map((item) => {
            const dish = dishMap.get(String(item.dishId));
            if (!dish) {
              throw new Error("DISH_NOT_FOUND");
            }
            if (params.addedBy === "CUSTOMER_QR" && !dish.isAvailable) {
              throw new Error(`DISH_UNAVAILABLE:${dish.name}`);
            }

            const portionLabel = item.portionLabel ? String(item.portionLabel).trim() : null;
            let officialUnitPrice =
              dish.discountPrice !== null &&
              dish.discountPrice !== undefined &&
              Number(dish.discountPrice) > 0
                ? Number(dish.discountPrice)
                : Number(dish.basePrice);

            if (portionLabel) {
              const matchedPortion = dish.portions.find((p) => p.label === portionLabel);
              if (!matchedPortion) {
                throw new Error(`PORTION_NOT_FOUND:${dish.name}`);
              }
              officialUnitPrice = Number(matchedPortion.price);
            }

            if (!Number.isFinite(officialUnitPrice) || officialUnitPrice < 0) {
              throw new Error(`INVALID_PRICE:${dish.name}`);
            }

            const quantity = Number(item.quantity ?? 1);
            return {
              dishId: dish.id,
              dishName: dish.name,
              portionLabel,
              unitPrice: officialUnitPrice,
              quantity,
              subtotal: officialUnitPrice * quantity,
              notes: item.notes ? String(item.notes).slice(0, 250) : null,
            };
          });

          const activeSessions = await tx.tableSession.findMany({
            where: {
              tableNumber: params.normalizedTable,
              status: { notIn: ["CLOSED", "CANCELLED"] },
            },
            include: { items: true },
            orderBy: { createdAt: "asc" },
          });

          const primarySession = activeSessions[0] || null;

          if (activeSessions.length > 1 && primarySession) {
            const duplicateSessions = activeSessions.slice(1);
            for (const dup of duplicateSessions) {
              await tx.orderItem.updateMany({
                where: { tableSessionId: dup.id },
                data: { tableSessionId: primarySession.id },
              });
              await tx.tableSession.update({
                where: { id: dup.id },
                data: { status: "CLOSED", closedBy: "Sistema (Auto-Unificación)" },
              });
            }
          }

          let sessionId: string;
          let roundNumber = 1;

          if (primarySession) {
            if (params.addedBy === "CUSTOMER_QR" && primarySession.status === "BILL_REQUESTED") {
              throw new Error("SESSION_BILL_REQUESTED");
            }
            sessionId = primarySession.id;
            const maxRound = primarySession.items.reduce(
              (max, it) => Math.max(max, it.round || 1),
              1
            );
            roundNumber = maxRound + 1;

            const itemStatus =
              params.addedBy === "CUSTOMER_QR" ? "PENDING_CONFIRMATION" : "CONFIRMED";

            await tx.orderItem.createMany({
              data: verifiedItems.map((vi) => ({
                tableSessionId: sessionId,
                dishId: vi.dishId,
                dishName: vi.dishName,
                portionLabel: vi.portionLabel,
                unitPrice: vi.unitPrice,
                quantity: vi.quantity,
                subtotal: vi.subtotal,
                notes: vi.notes,
                addedBy: params.addedBy,
                addedByName: params.addedByName,
                round: roundNumber,
                status: itemStatus,
              })),
            });

            const updateData: {
              waiterId?: string;
              status?: "PENDING_CONFIRMATION" | "OPEN";
              total: number;
            } = { total: 0 };

            if (params.waiterId && !primarySession.waiterId) {
              updateData.waiterId = params.waiterId;
            }

            if (params.addedBy === "CUSTOMER_QR") {
              updateData.status = "PENDING_CONFIRMATION";
            } else if (
              primarySession.status === "PENDING_CONFIRMATION" ||
              primarySession.status === "BILL_REQUESTED"
            ) {
              updateData.status = "OPEN";
            }

            const existingValidTotal = primarySession.items
              .filter((it) => it.status !== "CANCELLED")
              .reduce((acc, it) => acc + Number(it.subtotal), 0);
            const addedTotal = verifiedItems.reduce((acc, it) => acc + it.subtotal, 0);
            updateData.total = roundCop(existingValidTotal + addedTotal);

            await tx.tableSession.update({
              where: { id: sessionId },
              data: updateData,
            });
          } else {
            const initialStatus =
              params.addedBy === "CUSTOMER_QR" ? "PENDING_CONFIRMATION" : "OPEN";
            const initialTotal = verifiedItems.reduce((acc, it) => acc + it.subtotal, 0);

            const newSession = await tx.tableSession.create({
              data: {
                tableNumber: params.normalizedTable,
                status: initialStatus,
                waiterId: params.waiterId,
                total: initialTotal,
                items: {
                  create: verifiedItems.map((vi) => ({
                    dishId: vi.dishId,
                    dishName: vi.dishName,
                    portionLabel: vi.portionLabel,
                    unitPrice: vi.unitPrice,
                    quantity: vi.quantity,
                    subtotal: vi.subtotal,
                    notes: vi.notes,
                    addedBy: params.addedBy,
                    addedByName: params.addedByName,
                    round: 1,
                    status:
                      params.addedBy === "CUSTOMER_QR" ? "PENDING_CONFIRMATION" : "CONFIRMED",
                  })),
                },
              },
            });

            sessionId = newSession.id;
            roundNumber = 1;
          }

          return { sessionId, roundNumber };
        },
        { maxWait: 20000, timeout: 30000 }
      );
      break;
    } catch (err: unknown) {
      lastError = err;
      const e = err as { code?: string; message?: string };
      const isConflict =
        e.code === "P2034" ||
        e.code === "P2002" ||
        e.code === "P2028" ||
        e.message?.includes("deadlock") ||
        e.message?.includes("conflict") ||
        e.message?.includes("expired transaction") ||
        e.message?.includes("could not serialize");

      if (isConflict && attempts < maxAttempts) {
        const delay = 40 * attempts + Math.floor(Math.random() * 40);
        await new Promise((resolve) => setTimeout(resolve, delay));
        continue;
      }
      throw err;
    }
  }

  if (!result) {
    throw lastError || new Error("No se pudo procesar la comanda tras múltiples reintentos");
  }

  return result;
}

export async function checkoutTableSession(params: {
  sessionId: string;
  actorName: string;
  paymentMethod: string;
  cashPaidAmount?: number | string | null;
  cashChange?: number | string | null;
  mixedCash?: number | string | null;
  mixedTransfer?: number | string | null;
}) {
  return prisma.$transaction(async (tx) => {
    const preSession = await tx.tableSession.findUnique({
      where: { id: params.sessionId },
      select: { tableNumber: true },
    });

    if (!preSession) {
      return { error: "Sesión de mesa no encontrada", status: 404 as const };
    }

    const lockKey = `pio_table_${preSession.tableNumber}`;
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`;

    const session = await tx.tableSession.findUnique({
      where: { id: params.sessionId },
      include: { items: true },
    });

    if (!session) {
      return { error: "Sesión de mesa no encontrada", status: 404 as const };
    }

    if (session.status === "CLOSED") {
      return { error: "Esta mesa ya fue cobrada y liberada", status: 400 as const };
    }

    if (session.status === "CANCELLED") {
      return { error: "Esta cuenta fue anulada y no puede cobrarse", status: 400 as const };
    }

    const hasPendingConfirmation = session.items.some(
      (it) => it.status === "PENDING_CONFIRMATION"
    );
    if (hasPendingConfirmation) {
      return {
        error: "Hay platos enviados por QR pendientes de confirmación. Confírmalos o recházalos antes de cobrar.",
        status: 400 as const,
      };
    }

    const validItems = session.items.filter((it) => it.status !== "CANCELLED");
    const finalTotal = roundCop(validItems.reduce((acc, it) => acc + Number(it.subtotal), 0));

    const activeShift = await tx.cashShift.findFirst({
      where: { status: "OPEN" },
      orderBy: { openedAt: "desc" },
      select: { id: true },
    });

    const breakdown = buildPaymentBreakdown({
      paymentMethod: params.paymentMethod,
      total: finalTotal,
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

    const fullClosedBy = `${params.actorName} • ${paymentDesc}`;
    const now = new Date();

    const updated = await tx.tableSession.updateMany({
      where: {
        id: params.sessionId,
        status: { not: "CLOSED" },
      },
      data: {
        status: "CLOSED",
        total: finalTotal,
        paidAt: session.paidAt ?? now,
        closedAt: now,
        closedBy: fullClosedBy,
        cashShiftId: session.cashShiftId ?? (activeShift ? activeShift.id : null),
      },
    });

    if (updated.count === 0) {
      return { error: "Esta mesa ya fue cobrada por otra petición", status: 409 as const };
    }

    await tx.sessionPayment.upsert({
      where: { tableSessionId: params.sessionId },
      update: {
        method: breakdown.method,
        cashAmount: breakdown.cashAmount,
        digitalAmount: breakdown.digitalAmount,
        cardAmount: breakdown.cardAmount,
        cashPaid: breakdown.cashPaid,
        cashChange: breakdown.cashChange,
      },
      create: {
        tableSessionId: params.sessionId,
        method: breakdown.method,
        cashAmount: breakdown.cashAmount,
        digitalAmount: breakdown.digitalAmount,
        cardAmount: breakdown.cardAmount,
        cashPaid: breakdown.cashPaid,
        cashChange: breakdown.cashChange,
      },
    });

    return {
      status: 200 as const,
      data: {
        tableNumber: session.tableNumber,
        total: finalTotal,
        closedAt: now,
        closedBy: fullClosedBy,
        paymentDesc,
      },
    };
  });
}
