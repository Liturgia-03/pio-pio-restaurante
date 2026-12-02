import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { dishSchema } from "@/lib/validations";
import { getSessionUser } from "@/lib/auth";

function generateSlug(name: string): string {
  return (
    name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") +
    "-" +
    Math.random().toString(36).substring(2, 6)
  );
}

function serializeDish<
  T extends {
    basePrice: { toString(): string } | number;
    discountPrice: { toString(): string } | number | null;
    portions: Array<{ price: { toString(): string } | number }>;
  }
>(d: T) {
  return {
    ...d,
    basePrice: Number(d.basePrice),
    discountPrice: d.discountPrice !== null ? Number(d.discountPrice) : null,
    portions: d.portions.map((p) => ({
      ...p,
      price: Number(p.price),
    })),
  };
}

export async function GET(request: Request) {
  try {
    const authUser = await getSessionUser();
    if (!authUser || (authUser.role !== "ADMIN" && authUser.role !== "SUPER_ADMIN")) {
      return NextResponse.json(
        { success: false, data: null, message: "No autorizado", error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const categoryId = searchParams.get("categoryId");

    const where: { categoryId?: string } = {};
    if (categoryId) {
      where.categoryId = categoryId;
    }

    const dishes = await prisma.dish.findMany({
      where,
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      include: {
        category: true,
        portions: {
          orderBy: { price: "asc" },
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: dishes.map(serializeDish),
      message: "Platos obtenidos exitosamente",
      error: null,
    });
  } catch (error) {
    console.error("Error al obtener platos admin:", error);
    return NextResponse.json(
      {
        success: false,
        data: null,
        message: "Error al obtener platos",
        error: "Fetch failed",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const authUser = await getSessionUser();
    if (!authUser || (authUser.role !== "ADMIN" && authUser.role !== "SUPER_ADMIN")) {
      return NextResponse.json(
        { success: false, data: null, message: "No autorizado", error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = dishSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          data: null,
          message: parsed.error.issues[0]?.message || "Datos del plato inválidos",
          error: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const { portions, ...dishData } = parsed.data;
    const slug = generateSlug(dishData.name);

    const newDish = await prisma.dish.create({
      data: {
        ...dishData,
        slug,
        portions: {
          create: (portions || []).map((p) => ({
            label: p.label,
            price: p.price,
            isDefault: p.isDefault,
          })),
        },
      },
      include: {
        category: true,
        portions: true,
      },
    });

    revalidatePath("/");
    revalidatePath("/menu");
    revalidateTag("public-menu", { expire: 0 });

    return NextResponse.json(
      {
        success: true,
        data: serializeDish(newDish),
        message: "Plato creado exitosamente",
        error: null,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error al crear plato:", error);
    return NextResponse.json(
      {
        success: false,
        data: null,
        message: "Error al guardar el plato",
        error: "Create failed",
      },
      { status: 500 }
    );
  }
}
