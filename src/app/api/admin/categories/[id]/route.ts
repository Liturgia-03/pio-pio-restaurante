import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { categorySchema } from "@/lib/validations";
import { requireAdminUser } from "@/lib/auth";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const adminUser = await requireAdminUser();
    if (!adminUser) {
      return NextResponse.json(
        { success: false, data: null, message: "No autorizado", error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await params;
    const body = await request.json();
    const parsed = categorySchema.safeParse(body);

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

    const updated = await prisma.category.update({
      where: { id },
      data: parsed.data,
    });

    revalidatePath("/");
    revalidatePath("/menu");
    revalidateTag("public-menu", { expire: 0 });

    return NextResponse.json({
      success: true,
      data: updated,
      message: "Categoría actualizada exitosamente",
      error: null,
    });
  } catch (error: unknown) {
    console.error("Error al actualizar categoría:", error);
    return NextResponse.json(
      {
        success: false,
        data: null,
        message: "Error al actualizar categoría",
        error: "Internal error",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const adminUser = await requireAdminUser();
    if (!adminUser) {
      return NextResponse.json(
        { success: false, data: null, message: "No autorizado", error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await params;
    await prisma.category.delete({
      where: { id },
    });

    revalidatePath("/");
    revalidatePath("/menu");
    revalidateTag("public-menu", { expire: 0 });

    return NextResponse.json({
      success: true,
      data: null,
      message: "Categoría eliminada exitosamente",
      error: null,
    });
  } catch (error: unknown) {
    console.error("Error al eliminar categoría:", error);
    return NextResponse.json(
      {
        success: false,
        data: null,
        message: "Error al eliminar categoría. Verifique que no tenga platos asociados.",
        error: "Internal error",
      },
      { status: 500 }
    );
  }
}

