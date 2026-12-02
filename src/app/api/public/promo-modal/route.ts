import { NextResponse } from "next/server";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const getCachedPublicPromo = unstable_cache(
  async () => {
    const promo = await prisma.promotionalModal.findFirst({
      where: { isActive: true },
      orderBy: { updatedAt: "desc" },
    });

    return promo
      ? {
          ...promo,
          regularPrice: promo.regularPrice !== null ? Number(promo.regularPrice) : null,
          promoPrice: promo.promoPrice !== null ? Number(promo.promoPrice) : null,
        }
      : null;
  },
  ["public-promo-modal-data"],
  { tags: ["public-menu"], revalidate: 30 }
);

export async function GET() {
  try {
    const serializedPromo = await getCachedPublicPromo();

    return NextResponse.json(
      {
        success: true,
        data: serializedPromo,
        message: serializedPromo ? "Promoción obtenida exitosamente" : "No hay promoción activa",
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
    console.error("Error al obtener promoción:", error);
    return NextResponse.json(
      {
        success: false,
        data: null,
        message: "Error al cargar la promoción",
        error: "Promo fetch failed",
      },
      { status: 500 }
    );
  }
}
