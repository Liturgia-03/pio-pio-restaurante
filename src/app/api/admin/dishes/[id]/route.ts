import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { dishSchema } from "@/lib/validations";
import { getSessionUser } from "@/lib/auth";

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

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await getSessionUser();
    if (!authUser || (authUser.role !== "ADMIN" && authUser.role !== "SUPER_ADMIN")) {
      return NextResponse.json(
        { success: false, data: null, message: "No autorizado", error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await params;
    const dish = await prisma.dish.findUnique({
      where: { id },
      include: {
        category: true,
        portions: {
          orderBy: { price: "asc" },
        },
      },
    });

    if (!dish) {
      return NextResponse.json(
        { success: false, data: null, message: "Plato no encontrado", error: "Not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: serializeDish(dish),
      message: "Plato encontrado",
      error: null,
    });
  } catch (error) {
    console.error("Error al obtener plato:", error);
    return NextResponse.json(
      { success: false, data: null, message: "Error al obtener plato", error: "Fetch failed" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await getSessionUser();
    if (!authUser || (authUser.role !== "ADMIN" && authUser.role !== "SUPER_ADMIN")) {
      return NextResponse.json(
        { success: false, data: null, message: "No autorizado", error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await params;
    const body = await request.json().catch(() => null);
    const parsed = dishSchema.safeParse(body);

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

    const { portions, ...dishData } = parsed.data;

    const existing = await prisma.dish.findUnique({ where: { id }, select: { id: true } });
    if (!existing) {
      return NextResponse.json(
        { success: false, data: null, message: "Plato no encontrado", error: "Not found" },
        { status: 404 }
      );
    }

    const updatedDish = await prisma.$transaction(async (tx) => {
      await tx.dishPortion.deleteMany({
        where: { dishId: id },
      });

      return tx.dish.update({
        where: { id },
        data: {
          ...dishData,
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
    });

    revalidatePath("/");
    revalidatePath("/menu");
    revalidateTag("public-menu", { expire: 0 });

    return NextResponse.json({
      success: true,
      data: serializeDish(updatedDish),
      message: "Plato actualizado exitosamente",
      error: null,
    });
  } catch (error) {
    console.error("Error al actualizar plato:", error);
    return NextResponse.json(
      {
        success: false,
        data: null,
        message: "Error al actualizar plato",
        error: "Update failed",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await getSessionUser();
    if (!authUser || (authUser.role !== "ADMIN" && authUser.role !== "SUPER_ADMIN")) {
      return NextResponse.json(
        { success: false, data: null, message: "No autorizado", error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await params;
    const existing = await prisma.dish.findUnique({ where: { id }, select: { id: true } });
    if (!existing) {
      return NextResponse.json(
        { success: false, data: null, message: "Plato no encontrado", error: "Not found" },
        { status: 404 }
      );
    }

    await prisma.dish.delete({
      where: { id },
    });

    revalidatePath("/");
    revalidatePath("/menu");
    revalidateTag("public-menu", { expire: 0 });

    return NextResponse.json({
      success: true,
      data: null,
      message: "Plato eliminado exitosamente",
      error: null,
    });
  } catch (error) {
    console.error("Error al eliminar plato:", error);
    return NextResponse.json(
      {
        success: false,
        data: null,
        message: "Error al eliminar plato",
        error: "Delete failed",
      },
      { status: 500 }
    );
  }
}
