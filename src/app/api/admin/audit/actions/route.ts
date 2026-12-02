import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { verifyAdminAuthorization } from "@/lib/admin-auth-check";
import { buildPaymentBreakdown } from "@/lib/caja-helpers";
import { formatDate, getBogotaPeriodBounds } from "@/lib/formatters";
import { checkRateLimit, getClientIp, resetRateLimit } from "@/lib/rate-limit";
import { recalculateClosedShiftById } from "@/services/caja.service";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const authSession = await getSessionUser();
    if (!authSession || (authSession.role !== "ADMIN" && authSession.role !== "SUPER_ADMIN")) {
      return NextResponse.json(
        { success: false, message: "No autorizado" },
        { status: 401 }
      );
    }

    const ip = getClientIp(request);
    const rateKey = `admin_audit_pin:${ip}:${authSession.userId}`;
    const rate = checkRateLimit(rateKey, 6, 15 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          success: false,
          message: `Demasiados intentos de autorización fallidos. Espera ${rate.retryAfterSeconds} segundos.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        }
      );
    }

    const body = await request.json().catch(() => ({}));
    const {
      action,
      pinOrPassword,
      reason,
      sessionId,
      shiftId,
      newPaymentMethod,
      mixedCash,
      mixedTransfer,
      startDate,
      endDate,
      includeExpenses = false,
    } = body;

    const auth = await verifyAdminAuthorization(pinOrPassword);
    if (!auth.authorized) {
      return NextResponse.json(
        { success: false, message: auth.error || "PIN o contraseña de Administrador incorrecto" },
        { status: 401 }
      );
    }

    resetRateLimit(rateKey);

    if (!reason || String(reason).trim().length < 3) {
      return NextResponse.json(
        { success: false, message: "Debes ingresar un motivo justificado para esta acción (mínimo 3 caracteres)" },
        { status: 400 }
      );
    }

    const approvedBy = authSession.name || auth.username;
    const cleanReason = String(reason).trim();

    // =========================================================================
    // ACCIÓN A: REACTIVAR CUENTA COBRADA POR ERROR
    // =========================================================================
    if (action === "REACTIVATE_SESSION") {
      if (!sessionId) {
        return NextResponse.json({ success: false, message: "ID de sesión requerido" }, { status: 400 });
      }

      const result = await prisma.$transaction(async (tx) => {
        const sessionMeta = await tx.tableSession.findUnique({
          where: { id: sessionId },
          select: { id: true, tableNumber: true },
        });

        if (!sessionMeta) {
          return { error: "Cuenta no encontrada", status: 404 as const };
        }

        const lockKey = `pio_table_${sessionMeta.tableNumber}`;
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`;

        const session = await tx.tableSession.findUnique({
          where: { id: sessionId },
          include: { items: true },
        });

        if (!session) {
          return { error: "Cuenta no encontrada", status: 404 as const };
        }

        if (session.status !== "CLOSED" && session.status !== "CANCELLED") {
          return {
            error: `La cuenta ${session.tableNumber} ya se encuentra activa (${session.status})`,
            status: 400 as const,
          };
        }

        const isBarra = session.tableNumber.toUpperCase().includes("BARRA");
        if (!isBarra) {
          const conflictingActive = await tx.tableSession.findFirst({
            where: {
              tableNumber: session.tableNumber,
              id: { not: session.id },
              status: { notIn: ["CLOSED", "CANCELLED"] },
            },
            select: { id: true, status: true },
          });

          if (conflictingActive) {
            return {
              error: `La Mesa #${session.tableNumber} ya tiene otra comanda activa (${conflictingActive.status}). Cóbrala o anúlala antes de reactivar esta cuenta.`,
              status: 409 as const,
            };
          }
        }

        const priorShiftId = session.cashShiftId;

        await tx.sessionPayment.deleteMany({
          where: { tableSessionId: sessionId },
        });

        const updated = await tx.tableSession.update({
          where: { id: sessionId },
          data: {
            status: "OPEN",
            paidAt: null,
            closedAt: null,
            cashShiftId: null,
            closedBy: `Reactivada por ${approvedBy}: ${cleanReason}`,
          },
        });

        if (priorShiftId) {
          await recalculateClosedShiftById(tx, priorShiftId);
        }

        await tx.auditLog.create({
          data: {
            action: "REACTIVATE_SESSION",
            description: `Reactivación de cuenta ${session.tableNumber} (Total: $${Number(session.total).toLocaleString()})`,
            reason: cleanReason,
            approvedBy,
            targetId: session.id,
            targetType: "SESSION",
            previousData: JSON.stringify({
              status: session.status,
              total: Number(session.total),
              closedAt: session.closedAt,
              closedBy: session.closedBy,
            }),
            newData: JSON.stringify({ status: "OPEN" }),
          },
        });

        return { status: 200 as const, tableNumber: session.tableNumber, updated };
      });

      if ("error" in result) {
        return NextResponse.json({ success: false, message: result.error }, { status: result.status });
      }

      return NextResponse.json({
        success: true,
        message: `Cuenta ${result.tableNumber} reactivada exitosamente. Ya se encuentra disponible nuevamente en el sistema.`,
        data: result.updated,
      });
    }

    // =========================================================================
    // ACCIÓN B: CORREGIR FORMA DE PAGO EN CUENTA YA COBRADA
    // =========================================================================
    if (action === "EDIT_PAYMENT_METHOD") {
      if (!sessionId || !newPaymentMethod) {
        return NextResponse.json(
          { success: false, message: "ID de sesión y nuevo método de pago son requeridos" },
          { status: 400 }
        );
      }

      const result = await prisma.$transaction(async (tx) => {
        const session = await tx.tableSession.findUnique({
          where: { id: sessionId },
        });

        if (!session) {
          return { error: "Cuenta no encontrada", status: 404 as const };
        }

        if (session.status === "CANCELLED") {
          return {
            error: "No se puede corregir la forma de pago de una venta anulada",
            status: 400 as const,
          };
        }

        if (session.status !== "CLOSED" && !session.paidAt) {
          return {
            error: "La cuenta aún no ha sido cobrada",
            status: 400 as const,
          };
        }

        const breakdown = buildPaymentBreakdown({
          paymentMethod: newPaymentMethod,
          total: Number(session.total || 0),
          mixedCash,
          mixedTransfer,
        });

        let newPaymentDesc = "Efectivo";
        if (breakdown.method === "NEQUI") {
          newPaymentDesc = "Nequi/Daviplata";
        } else if (breakdown.method === "CARD") {
          newPaymentDesc = "Datáfono/Tarjeta";
        } else if (breakdown.method === "MIXED") {
          newPaymentDesc = `Pago Mixto (Efectivo: $${breakdown.cashAmount.toLocaleString()} + Nequi: $${breakdown.digitalAmount.toLocaleString()})`;
        }

        const prefix = session.closedBy?.split("•")[0]?.trim() || "Admin en Caja";
        const newClosedBy = `${prefix} • ${newPaymentDesc} [Corregido por ${approvedBy}]`;

        await tx.sessionPayment.upsert({
          where: { tableSessionId: sessionId },
          update: {
            method: breakdown.method,
            cashAmount: breakdown.cashAmount,
            digitalAmount: breakdown.digitalAmount,
            cardAmount: breakdown.cardAmount,
            ...(breakdown.method !== "CASH"
              ? { cashPaid: null, cashChange: null }
              : {}),
          },
          create: {
            tableSessionId: sessionId,
            method: breakdown.method,
            cashAmount: breakdown.cashAmount,
            digitalAmount: breakdown.digitalAmount,
            cardAmount: breakdown.cardAmount,
          },
        });

        const updated = await tx.tableSession.update({
          where: { id: sessionId },
          data: { closedBy: newClosedBy },
        });

        if (session.cashShiftId) {
          await recalculateClosedShiftById(tx, session.cashShiftId);
        }

        await tx.auditLog.create({
          data: {
            action: "EDIT_PAYMENT_METHOD",
            description: `Corrección de forma de pago en ${session.tableNumber} a ${breakdown.method}`,
            reason: cleanReason,
            approvedBy,
            targetId: session.id,
            targetType: "SESSION",
            previousData: JSON.stringify({ closedBy: session.closedBy }),
            newData: JSON.stringify({ closedBy: newClosedBy, payment: breakdown }),
          },
        });

        return { status: 200 as const, tableNumber: session.tableNumber, newPaymentDesc, updated };
      });

      if ("error" in result) {
        return NextResponse.json({ success: false, message: result.error }, { status: result.status });
      }

      return NextResponse.json({
        success: true,
        message: `Forma de pago de ${result.tableNumber} actualizada a ${result.newPaymentDesc}. El arqueo de caja se ha recalibrado.`,
        data: result.updated,
      });
    }

    // =========================================================================
    // ACCIÓN C: ANULACIÓN FORMAL DE VENTA (VENTA NULA / DEVOLUCIÓN)
    // =========================================================================
    if (action === "CANCEL_SESSION") {
      if (!sessionId) {
        return NextResponse.json({ success: false, message: "ID de sesión requerido" }, { status: 400 });
      }

      const result = await prisma.$transaction(async (tx) => {
        const session = await tx.tableSession.findUnique({
          where: { id: sessionId },
        });

        if (!session) {
          return { error: "Cuenta no encontrada", status: 404 as const };
        }

        const priorShiftId = session.cashShiftId;

        await tx.sessionPayment.deleteMany({
          where: { tableSessionId: sessionId },
        });

        const updated = await tx.tableSession.update({
          where: { id: sessionId },
          data: {
            status: "CANCELLED",
            paidAt: null,
            cashShiftId: null,
            closedBy: `ANULADA por ${approvedBy} • Motivo: ${cleanReason}`,
          },
        });

        if (priorShiftId) {
          await recalculateClosedShiftById(tx, priorShiftId);
        }

        await tx.auditLog.create({
          data: {
            action: "CANCEL_SESSION",
            description: `Anulación formal de venta ${session.tableNumber} por $${Number(session.total).toLocaleString()}`,
            reason: cleanReason,
            approvedBy,
            targetId: session.id,
            targetType: "SESSION",
            previousData: JSON.stringify({
              status: session.status,
              total: Number(session.total),
              closedBy: session.closedBy,
            }),
            newData: JSON.stringify({ status: "CANCELLED" }),
          },
        });

        return { status: 200 as const, tableNumber: session.tableNumber, updated };
      });

      if ("error" in result) {
        return NextResponse.json({ success: false, message: result.error }, { status: result.status });
      }

      return NextResponse.json({
        success: true,
        message: `Venta ${result.tableNumber} marcada como ANULADA. No sumará al total de ventas del día.`,
        data: result.updated,
      });
    }

    // =========================================================================
    // ACCIÓN D: ELIMINACIÓN DEFINITIVA DE UNA CUENTA ESPECÍFICA
    // =========================================================================
    if (action === "DELETE_SESSION") {
      if (!sessionId) {
        return NextResponse.json({ success: false, message: "ID de sesión requerido" }, { status: 400 });
      }

      const result = await prisma.$transaction(async (tx) => {
        const session = await tx.tableSession.findUnique({
          where: { id: sessionId },
          include: { items: true },
        });

        if (!session) {
          return { error: "Cuenta no encontrada", status: 404 as const };
        }

        await tx.auditLog.create({
          data: {
            action: "DELETE_SESSION",
            description: `Eliminación definitiva de cuenta ${session.tableNumber} ($${Number(session.total).toLocaleString()})`,
            reason: cleanReason,
            approvedBy,
            targetId: session.id,
            targetType: "SESSION",
            previousData: JSON.stringify({
              tableNumber: session.tableNumber,
              total: Number(session.total),
              status: session.status,
              closedAt: session.closedAt,
              itemsCount: session.items.length,
            }),
          },
        });

        await tx.tableSession.delete({
          where: { id: sessionId },
        });

        if (session.cashShiftId) {
          await recalculateClosedShiftById(tx, session.cashShiftId);
        }

        return { status: 200 as const, tableNumber: session.tableNumber };
      });

      if ("error" in result) {
        return NextResponse.json({ success: false, message: result.error }, { status: result.status });
      }

      return NextResponse.json({
        success: true,
        message: `Cuenta ${result.tableNumber} eliminada definitivamente del sistema.`,
      });
    }

    // =========================================================================
    // ACCIÓN E: REABRIR TURNO DE CAJA LIQUIDADO POR ERROR
    // =========================================================================
    if (action === "REOPEN_SHIFT") {
      if (!shiftId) {
        return NextResponse.json({ success: false, message: "ID de turno requerido" }, { status: 400 });
      }

      const result = await prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('pio_cash_shift_lock'))`;

        const shift = await tx.cashShift.findUnique({
          where: { id: shiftId },
        });

        if (!shift) {
          return { error: "Turno no encontrado", status: 404 as const };
        }

        const anotherOpen = await tx.cashShift.findFirst({
          where: { status: "OPEN" },
        });

        if (anotherOpen) {
          return {
            error: `Ya existe otro turno abierto actualmente (#${anotherOpen.id.slice(-4)}). Debes cerrarlo antes de reabrir este.`,
            status: 400 as const,
          };
        }

        const updated = await tx.cashShift.update({
          where: { id: shiftId },
          data: {
            status: "OPEN",
            closedAt: null,
            notes: shift.notes
              ? `${shift.notes} • [Reabierto por ${approvedBy}: ${cleanReason}]`
              : `[Reabierto por ${approvedBy}: ${cleanReason}]`,
          },
        });

        await tx.auditLog.create({
          data: {
            action: "REOPEN_SHIFT",
            description: `Reapertura de turno de caja cerrado del ${formatDate(shift.openedAt)}`,
            reason: cleanReason,
            approvedBy,
            targetId: shift.id,
            targetType: "SHIFT",
            previousData: JSON.stringify({
              status: shift.status,
              actualCash: shift.actualCash !== null ? Number(shift.actualCash) : null,
              difference: shift.difference !== null ? Number(shift.difference) : null,
            }),
            newData: JSON.stringify({ status: "OPEN" }),
          },
        });

        return { status: 200 as const, updated };
      });

      if ("error" in result) {
        return NextResponse.json({ success: false, message: result.error }, { status: result.status });
      }

      return NextResponse.json({
        success: true,
        message: `Turno de caja reabierto exitosamente. Ya puedes seguir registrando ventas y gastos en este turno.`,
        data: result.updated,
      });
    }

    // =========================================================================
    // ACCIÓN F: LIMPIEZA MASIVA DE HISTORIAL / DATOS DE PRUEBA (EXCLUSIVO SUPER_ADMIN)
    // =========================================================================
    if (action === "CLEAR_HISTORY") {
      if (authSession.role !== "SUPER_ADMIN") {
        return NextResponse.json(
          { success: false, message: "La limpieza masiva del historial es exclusiva del Super Admin" },
          { status: 403 }
        );
      }

      if (!startDate || !endDate) {
        return NextResponse.json(
          { success: false, message: "Fecha de inicio y fin requeridas para la limpieza" },
          { status: 400 }
        );
      }

      const startParsed = new Date(startDate);
      const endParsed = new Date(endDate);
      if (isNaN(startParsed.getTime()) || isNaN(endParsed.getTime())) {
        return NextResponse.json(
          { success: false, message: "Fechas inválidas para la limpieza" },
          { status: 400 }
        );
      }
      const { startDate: start, endDate: end } = getBogotaPeriodBounds(
        "custom",
        null,
        String(startDate),
        String(endDate)
      );

      const result = await prisma.$transaction(async (tx) => {
        const deletedSessions = await tx.tableSession.deleteMany({
          where: {
            createdAt: { gte: start, lte: end },
            status: { in: ["CLOSED", "CANCELLED"] },
          },
        });

        let deletedExpensesCount = 0;
        if (includeExpenses) {
          const deletedExpenses = await tx.expense.deleteMany({
            where: { date: { gte: start, lte: end } },
          });
          deletedExpensesCount = deletedExpenses.count;
        }

        await tx.auditLog.create({
          data: {
            action: "CLEAR_HISTORY",
            description: `Limpieza de historial del ${formatDate(start)} al ${formatDate(end)} (${deletedSessions.count} cuentas eliminadas, ${deletedExpensesCount} gastos eliminados)`,
            reason: cleanReason,
            approvedBy,
            targetType: "HISTORY",
            previousData: JSON.stringify({
              sessionsPurged: deletedSessions.count,
              expensesPurged: deletedExpensesCount,
            }),
          },
        });

        return {
          sessionsCount: deletedSessions.count,
          expensesCount: deletedExpensesCount,
        };
      });

      return NextResponse.json({
        success: true,
        message: `Limpieza completada: se eliminaron ${result.sessionsCount} cuentas${includeExpenses ? ` y ${result.expensesCount} gastos` : ""} del período seleccionado.`,
      });
    }

    return NextResponse.json({ success: false, message: "Acción no reconocida" }, { status: 400 });
  } catch (error) {
    console.error("Error al ejecutar acción protegida:", error);
    return NextResponse.json(
      { success: false, message: "Error interno al ejecutar acción" },
      { status: 500 }
    );
  }
}
