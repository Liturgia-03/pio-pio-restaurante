import { NextResponse } from "next/server";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const getCachedPublicMenu = unstable_cache(
  async () => {
    const cats = await prisma.category.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      include: {
        dishes: {
          orderBy: { sortOrder: "asc" },
          include: {
            portions: {
              orderBy: { price: "asc" },
            },
          },
        },
      },
    });

    return cats.map((cat) => ({
      ...cat,
      dishes: cat.dishes.map((d) => ({
        ...d,
        basePrice: Number(d.basePrice),
        discountPrice: d.discountPrice !== null ? Number(d.discountPrice) : null,
        portions: d.portions.map((p) => ({
          ...p,
          price: Number(p.price),
        })),
      })),
    }));
  },
  ["public-menu-data"],
  { tags: ["public-menu"], revalidate: 30 }
);

export async function GET() {
  try {
    const categories = await getCachedPublicMenu();

    return NextResponse.json(
      {
        success: true,
        data: { categories },
        message: "Menú cargado exitosamente",
        error: null,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, must-revalidate",
        },
      }
    );
  } catch (error) {
    console.error("Error al obtener menú público:", error);
    return NextResponse.json(
      {
        success: false,
        data: null,
        message: "Error al cargar la carta del menú",
        error: "Menu fetch failed",
      },
      { status: 500 }
    );
  }
}
