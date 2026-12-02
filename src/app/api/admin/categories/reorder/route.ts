import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdminUser } from "@/lib/auth";

export async function PUT(request: Request) {
  try {
    const adminUser = await requireAdminUser();
    if (!adminUser) {
      return NextResponse.json(
        { success: false, data: null, message: "No autorizado", error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => null);
    const orderedIds = body?.orderedIds;

    if (
      !Array.isArray(orderedIds) ||
      orderedIds.length === 0 ||
      orderedIds.some((id) => typeof id !== "string" || !id.trim())
    ) {
      return NextResponse.json(
        {
          success: false,
          data: null,
          message: "Se requiere un arreglo 'orderedIds' con los identificadores de categorías",
          error: "Invalid input",
        },
        { status: 400 }
      );
    }

    await prisma.$transaction(
      orderedIds.map((id: string, index: number) =>
        prisma.category.update({
          where: { id },
          data: { sortOrder: index + 1 },
        })
      )
    );

    revalidatePath("/");
    revalidatePath("/menu");
    revalidateTag("public-menu", { expire: 0 });

    return NextResponse.json({
      success: true,
      data: null,
      message: "Orden de categorías actualizado exitosamente",
      error: null,
    });
  } catch (error: unknown) {
    console.error("Error al reordenar categorías:", error);
    return NextResponse.json(
      {
        success: false,
        data: null,
        message: "Error al actualizar el orden de categorías",
        error: "Internal error",
      },
      { status: 500 }
    );
  }
}

