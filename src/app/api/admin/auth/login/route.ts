import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { comparePassword, signToken, COOKIE_NAME } from "@/lib/auth";
import { loginSchema } from "@/lib/validations";
import { checkRateLimit, getClientIp, resetRateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const ipRate = checkRateLimit(`admin_login_ip:${ip}`, 12, 15 * 60 * 1000);
    if (!ipRate.allowed) {
      return NextResponse.json(
        {
          success: false,
          data: null,
          message: `Demasiados intentos fallidos. Intenta de nuevo en ${ipRate.retryAfterSeconds} segundos.`,
          error: "Too many requests",
        },
        {
          status: 429,
          headers: { "Retry-After": String(ipRate.retryAfterSeconds) },
        }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body) {
      return NextResponse.json(
        { success: false, data: null, message: "Cuerpo JSON inválido", error: "Bad request" },
        { status: 400 }
      );
    }

    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          data: null,
          message: parsed.error.issues[0]?.message || "Datos inválidos",
          error: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const identifier = (parsed.data.username || parsed.data.email || "").trim();
    const { password } = parsed.data;

    const userRateKey = `admin_login_id:${ip}:${identifier.toLowerCase()}`;
    const userRate = checkRateLimit(userRateKey, 8, 15 * 60 * 1000);
    if (!userRate.allowed) {
      return NextResponse.json(
        {
          success: false,
          data: null,
          message: `Cuenta temporalmente bloqueada por intentos fallidos. Espera ${userRate.retryAfterSeconds} segundos.`,
          error: "Too many requests",
        },
        {
          status: 429,
          headers: { "Retry-After": String(userRate.retryAfterSeconds) },
        }
      );
    }

    // Buscar primero por email único; si no existe, buscar por name con desambiguación segura
    let user = await prisma.user.findFirst({
      where: { email: { equals: identifier, mode: "insensitive" } },
    });

    if (!user) {
      const byName = await prisma.user.findMany({
        where: { name: { equals: identifier, mode: "insensitive" } },
      });
      if (byName.length === 1) {
        user = byName[0];
      }
    }

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          data: null,
          message: "Usuario o contraseña incorrectos",
          error: "Invalid credentials",
        },
        { status: 401 }
      );
    }

    const isMatch = await comparePassword(password, user.passwordHash);
    if (!isMatch) {
      return NextResponse.json(
        {
          success: false,
          data: null,
          message: "Usuario o contraseña incorrectos",
          error: "Invalid credentials",
        },
        { status: 401 }
      );
    }

    // Limpiar límite tras autenticación exitosa
    resetRateLimit(userRateKey);

    const token = await signToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    const response = NextResponse.json(
      {
        success: true,
        data: {
          user: {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
          },
        },
        message: "Inicio de sesión exitoso",
        error: null,
      },
      { status: 200 }
    );

    // Cookie HttpOnly (el JWT nunca se expone en el body JSON)
    response.cookies.set({
      name: COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7, // 7 días
      path: "/",
    });

    return response;
  } catch (error) {
    console.error("Error en login:", error);
    return NextResponse.json(
      {
        success: false,
        data: null,
        message: "Error interno del servidor",
        error: "Internal error",
      },
      { status: 500 }
    );
  }
}
