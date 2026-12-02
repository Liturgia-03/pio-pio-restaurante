import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export interface BarraConfig {
  activeBills: number[];
  paymentMethods: {
    cash: boolean;
    nequi: boolean;
    daviplata: boolean;
    card: boolean;
    mixed: boolean;
  };
  favoriteDishNames: string[];
}

export const DEFAULT_BARRA_CONFIG: BarraConfig = {
  activeBills: [100000, 50000, 20000, 10000, 5000, 2000],
  paymentMethods: {
    cash: true,
    nequi: true,
    daviplata: true,
    card: true,
    mixed: true,
  },
  favoriteDishNames: [
    "Pollo Asado Entero",
    "Medio Pollo Asado",
    "Cuarto de Pollo Asado",
    "Pollo Apanado Entero",
    "Medio Pollo Apanado",
    "Porción de Papa Salada",
    "Porción de Yuca al Vapor",
    "Gaseosa 1.5 Litros",
  ],
};

function normalizeConfig(row: {
  activeBills: unknown;
  paymentMethods: unknown;
  favoriteDishNames: unknown;
}): BarraConfig {
  return {
    activeBills: Array.isArray(row.activeBills)
      ? row.activeBills.map((n) => Number(n)).filter((n) => Number.isFinite(n) && n > 0)
      : DEFAULT_BARRA_CONFIG.activeBills,
    paymentMethods: {
      ...DEFAULT_BARRA_CONFIG.paymentMethods,
      ...(typeof row.paymentMethods === "object" && row.paymentMethods !== null
        ? (row.paymentMethods as Partial<BarraConfig["paymentMethods"]>)
        : {}),
    },
    favoriteDishNames: Array.isArray(row.favoriteDishNames)
      ? row.favoriteDishNames.map((s) => String(s))
      : DEFAULT_BARRA_CONFIG.favoriteDishNames,
  };
}

export async function GET() {
  try {
    const authUser = await getSessionUser();
    if (!authUser || (authUser.role !== "ADMIN" && authUser.role !== "SUPER_ADMIN")) {
      return NextResponse.json(
        { success: false, message: "No autorizado" },
        { status: 401 }
      );
    }

    let config = await prisma.barraConfig.findUnique({
      where: { id: "default" },
    });

    if (!config) {
      config = await prisma.barraConfig.create({
        data: {
          id: "default",
          activeBills: DEFAULT_BARRA_CONFIG.activeBills,
          paymentMethods: DEFAULT_BARRA_CONFIG.paymentMethods,
          favoriteDishNames: DEFAULT_BARRA_CONFIG.favoriteDishNames,
        },
      });
    }

    return NextResponse.json({
      success: true,
      data: normalizeConfig(config),
    });
  } catch (error) {
    console.error("Error al leer configuración de barra:", error);
    return NextResponse.json(
      { success: false, message: "Error al obtener configuración de barra" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const authUser = await getSessionUser();
    if (!authUser || (authUser.role !== "ADMIN" && authUser.role !== "SUPER_ADMIN")) {
      return NextResponse.json(
        { success: false, message: "No autorizado" },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body) {
      return NextResponse.json(
        { success: false, message: "Cuerpo JSON inválido" },
        { status: 400 }
      );
    }

    const existing = await prisma.barraConfig.findUnique({
      where: { id: "default" },
    });
    const current = existing ? normalizeConfig(existing) : DEFAULT_BARRA_CONFIG;

    const updated: BarraConfig = {
      activeBills: Array.isArray(body.activeBills)
        ? body.activeBills.map((n: unknown) => Number(n)).filter((n: number) => Number.isFinite(n) && n > 0)
        : current.activeBills,
      paymentMethods: {
        ...current.paymentMethods,
        ...(typeof body.paymentMethods === "object" && body.paymentMethods !== null
          ? body.paymentMethods
          : {}),
      },
      favoriteDishNames: Array.isArray(body.favoriteDishNames)
        ? body.favoriteDishNames.map((s: unknown) => String(s))
        : current.favoriteDishNames,
    };

    await prisma.barraConfig.upsert({
      where: { id: "default" },
      update: {
        activeBills: updated.activeBills,
        paymentMethods: updated.paymentMethods,
        favoriteDishNames: updated.favoriteDishNames,
      },
      create: {
        id: "default",
        activeBills: updated.activeBills,
        paymentMethods: updated.paymentMethods,
        favoriteDishNames: updated.favoriteDishNames,
      },
    });

    return NextResponse.json({
      success: true,
      data: updated,
      message: "Configuración de barra guardada en PostgreSQL",
    });
  } catch (error) {
    console.error("Error al guardar configuración de barra:", error);
    return NextResponse.json(
      { success: false, message: "Error al guardar configuración" },
      { status: 500 }
    );
  }
}
