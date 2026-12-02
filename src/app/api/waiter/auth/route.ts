import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  comparePin,
  hashPin,
  isPinHashed,
  signWaiterToken,
  WAITER_COOKIE_NAME,
} from "@/lib/auth";
import { checkRateLimit, getClientIp, resetRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rateKey = `waiter_auth:${ip}`;
    const rate = checkRateLimit(rateKey, 8, 10 * 60 * 1000); // Máx 8 intentos por IP cada 10 min

    if (!rate.allowed) {
      return NextResponse.json(
        {
          success: false,
          message: `Demasiados intentos con PIN. Espera ${rate.retryAfterSeconds} segundos.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body) {
      return NextResponse.json(
        { success: false, message: "Solicitud inválida" },
        { status: 400 }
      );
    }

    const waiterId = String(body.waiterId || "").trim();
    const pin = String(body.pin || "").trim();

    if (!/^\d{4}$/.test(pin)) {
      return NextResponse.json(
        { success: false, message: "El PIN debe ser numérico de 4 dígitos" },
        { status: 400 }
      );
    }

    let matchedWaiter: { id: string; name: string; pin: string; isActive: boolean } | null = null;

    if (waiterId) {
      const candidate = await prisma.waiter.findUnique({
        where: { id: waiterId },
      });
      if (candidate && candidate.isActive) {
        const isValid = await comparePin(pin, candidate.pin);
        if (isValid) {
          matchedWaiter = candidate;
        }
      }
    } else {
      const activeWaiters = await prisma.waiter.findMany({
        where: { isActive: true },
        orderBy: { createdAt: "asc" },
      });

      for (const candidate of activeWaiters) {
        const isValid = await comparePin(pin, candidate.pin);
        if (isValid) {
          matchedWaiter = candidate;
          break;
        }
      }
    }

    if (!matchedWaiter) {
      return NextResponse.json(
        { success: false, message: "PIN incorrecto o mesero inactivo" },
        { status: 401 }
      );
    }

    // Migración transparente a bcrypt si el PIN aún estaba en texto plano
    if (!isPinHashed(matchedWaiter.pin)) {
      const hashed = await hashPin(pin);
      await prisma.waiter.update({
        where: { id: matchedWaiter.id },
        data: { pin: hashed },
      }).catch(() => null);
    }

    resetRateLimit(rateKey);

    const token = await signWaiterToken({
      waiterId: matchedWaiter.id,
      name: matchedWaiter.name,
      role: "WAITER",
    });

    const response = NextResponse.json({
      success: true,
      message: `¡Bienvenido(a), ${matchedWaiter.name}!`,
      data: {
        id: matchedWaiter.id,
        name: matchedWaiter.name,
      },
    });

    response.cookies.set({
      name: WAITER_COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 16, // 16 horas de turno
      path: "/",
    });

    return response;
  } catch (error) {
    console.error("Error en autenticación de mesero:", error);
    return NextResponse.json(
      { success: false, message: "Error en autenticación" },
      { status: 500 }
    );
  }
}
