import prisma from "@/lib/prisma";
import PublicMenuClient from "@/components/public/PublicMenuClient";
import { CategoryWithDishes, ItemBadge, PromoModalData } from "@/types";

export const dynamic = "force-dynamic";

const defaultHeaderImages = [
  "https://images.unsplash.com/photo-1598103442097-8b74394b95c6?q=80&w=1200&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?q=80&w=1200&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?q=80&w=1200&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1544025162-d76694265947?q=80&w=1200&auto=format&fit=crop",
];

function parseImages(raw: string | null | undefined): string[] {
  if (!raw) return defaultHeaderImages;
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch { }
  return defaultHeaderImages;
}

export default async function PublicMenuPage() {
  let categories: CategoryWithDishes[] = [];
  let promo: PromoModalData | null = null;
  let settings = {
    restaurantName: "Pío Pío - Asadero y Restaurante",
    whatsappNumber: "573001234567",
    phone: "573001234567",
    address: "Carrera Principal con Calle 10, Centro",
    openingHours: "Lunes a Domingo: 10:00 AM a 9:00 PM",
    wifiSsid: "PioPio-Clientes",
    wifiPassword: "Parrilla2026*",
    logoUrl: "/logo-pio-pio.png",
    headerImages: defaultHeaderImages,
    headerTagline: "Asadero & Restaurante Tradicional",
    headerDescription: "El auténtico sabor a la brasa, broaster y platos típicos",
    facebookUrl: "",
    instagramUrl: "",
    websiteUrl: "",
  };

  try {
    const [rawCategories, rawPromo, rawSettings] = await Promise.all([
      prisma.category.findMany({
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
      }),
      prisma.promotionalModal.findFirst({
        where: { isActive: true },
        orderBy: { updatedAt: "desc" },
      }),
      prisma.restaurantSettings.findUnique({
        where: { id: "default" },
      }),
    ]);

    categories = rawCategories.map((cat) => ({
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      description: cat.description,
      iconName: cat.iconName,
      imageUrl: cat.imageUrl,
      sortOrder: cat.sortOrder,
      isActive: cat.isActive,
      dishes: cat.dishes.map((d) => ({
        id: d.id,
        categoryId: d.categoryId,
        name: d.name,
        slug: d.slug,
        description: d.description,
        basePrice: Number(d.basePrice),
        discountPrice: d.discountPrice !== null ? Number(d.discountPrice) : null,
        imageUrl: d.imageUrl,
        imagePublicId: d.imagePublicId,
        isAvailable: d.isAvailable,
        isFeatured: d.isFeatured,
        badge: d.badge as ItemBadge,
        preparationTime: d.preparationTime,
        servings: d.servings,
        sortOrder: d.sortOrder,
        portions: d.portions.map((p) => ({
          id: p.id,
          label: p.label,
          price: Number(p.price),
          isDefault: p.isDefault,
        })),
        createdAt: d.createdAt.toISOString(),
        updatedAt: d.updatedAt.toISOString(),
      })),
    }));

    if (rawPromo) {
      promo = {
        ...rawPromo,
        regularPrice: rawPromo.regularPrice !== null ? Number(rawPromo.regularPrice) : null,
        promoPrice: rawPromo.promoPrice !== null ? Number(rawPromo.promoPrice) : null,
      };
    }

    if (rawSettings) {
      settings = {
        restaurantName: rawSettings.name,
        whatsappNumber: rawSettings.whatsapp,
        phone: rawSettings.phone || rawSettings.whatsapp,
        address: rawSettings.address,
        openingHours: rawSettings.schedule,
        wifiSsid: rawSettings.wifiSsid || "",
        wifiPassword: rawSettings.wifiPassword || "",
        logoUrl: rawSettings.logoUrl || "/logo-pio-pio.png",
        headerImages: parseImages(rawSettings.headerImages),
        headerTagline: rawSettings.headerTagline || "Asadero & Restaurante Tradicional",
        headerDescription: rawSettings.headerDescription || "El auténtico sabor a la brasa, broaster y platos típicos",
        facebookUrl: rawSettings.facebookUrl || "",
        instagramUrl: rawSettings.instagramUrl || "",
        websiteUrl: rawSettings.websiteUrl || "",
      };
    }
  } catch (error) {
    console.error("Error al precargar datos SSR en el servidor:", error);
  }

  return (
    <PublicMenuClient
      initialCategories={categories}
      initialPromo={promo}
      initialSettings={settings}
    />
  );
}
