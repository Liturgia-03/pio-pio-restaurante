import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import prisma from "@/lib/prisma";
import { comparePassword, getSessionUser, hashPassword, hashPin } from "@/lib/auth";
import { adminSettingsUpdateSchema } from "@/lib/validations";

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

export async function GET() {
  try {
    const session = await getSessionUser();
    if (!session || (session.role !== "ADMIN" && session.role !== "SUPER_ADMIN")) {
      return NextResponse.json(
        { success: false, data: null, message: "No autorizado" },
        { status: 401 }
      );
    }

    let settings = await prisma.restaurantSettings.findUnique({
      where: { id: "default" },
    });

    if (!settings) {
      settings = await prisma.restaurantSettings.create({
        data: {
          id: "default",
          name: "Pío Pío - Asadero y Restaurante",
          whatsapp: "573001234567",
          phone: "573001234567",
          address: "Carrera Principal con Calle 10, Centro",
          schedule: "Lunes a Domingo: 10:00 AM a 9:00 PM",
          wifiSsid: "PioPio-Clientes",
          wifiPassword: "Parrilla2026*",
          headerImages: JSON.stringify(defaultHeaderImages),
          headerTagline: "Asadero & Restaurante Tradicional",
          headerDescription: "El auténtico sabor a la brasa, broaster y platos típicos",
        },
      });
    }

    const currentUser = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { email: true, name: true },
    });

    const headerImages = parseImages(settings.headerImages);

    return NextResponse.json({
      success: true,
      data: {
        restaurantName: settings.name,
        whatsappNumber: settings.whatsapp,
        phone: settings.phone,
        address: settings.address,
        openingHours: settings.schedule,
        wifiSsid: settings.wifiSsid,
        wifiPassword: settings.wifiPassword,
        logoUrl: settings.logoUrl || "/logo-pio-pio.png",
        facebookUrl: settings.facebookUrl || "",
        instagramUrl: settings.instagramUrl || "",
        websiteUrl: settings.websiteUrl || "",
        totalTables: settings.totalTables || 15,
        headerImages,
        headerTagline: settings.headerTagline || "Asadero & Restaurante Tradicional",
        headerDescription: settings.headerDescription || "El auténtico sabor a la brasa, broaster y platos típicos",
        adminUsername: currentUser?.name || currentUser?.email || "",
        adminPinConfigured: Boolean(settings.adminPin),
      },
    });
  } catch (error) {
    console.error("Error al leer ajustes:", error);
    return NextResponse.json(
      { success: false, data: null, message: "Error al leer ajustes" },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const session = await getSessionUser();
    if (!session || (session.role !== "ADMIN" && session.role !== "SUPER_ADMIN")) {
      return NextResponse.json(
        { success: false, data: null, message: "No autorizado" },
        { status: 401 }
      );
    }

    const rawBody = await request.json().catch(() => null);
    if (!rawBody) {
      return NextResponse.json(
        { success: false, data: null, message: "Cuerpo JSON inválido" },
        { status: 400 }
      );
    }

    const parsedBody = adminSettingsUpdateSchema.safeParse(rawBody);
    if (!parsedBody.success) {
      return NextResponse.json(
        {
          success: false,
          data: null,
          message: parsedBody.error.issues[0]?.message || "Datos de configuración inválidos",
        },
        { status: 400 }
      );
    }
    const body = parsedBody.data;

    const headerImagesStr = Array.isArray(body.headerImages)
      ? JSON.stringify(body.headerImages)
      : typeof body.headerImages === "string"
        ? body.headerImages
        : undefined;

    // Validar y cifrar adminPin si fue enviado explícitamente (y no está vacío)
    let hashedAdminPin: string | undefined;
    if (body.adminPin !== undefined && String(body.adminPin).trim() !== "") {
      const cleanPin = String(body.adminPin).trim();
      if (!/^\d{4}$/.test(cleanPin)) {
        return NextResponse.json(
          { success: false, message: "El PIN de autorización rápida debe ser numérico de 4 dígitos" },
          { status: 400 }
        );
      }
      hashedAdminPin = await hashPin(cleanPin);
    }

    // 2. Validar primero cambio de credenciales antes de aplicar cambios en settings
    const newUsername = String(body.adminUsername || body.username || "").trim();
    const newPassword = String(body.newPassword || "").trim();
    const currentPassword = String(body.currentPassword || "");

    const currentUser = await prisma.user.findUnique({
      where: { id: session.userId },
    });

    const isChangingUsername = Boolean(
      currentUser && newUsername && newUsername !== currentUser.name && newUsername !== currentUser.email
    );
    const isChangingPassword = Boolean(newPassword);
    const isChangingAdminPin = Boolean(hashedAdminPin);

    if (isChangingAdminPin && session.role !== "SUPER_ADMIN") {
      return NextResponse.json(
        { success: false, message: "Solo el Super Admin puede modificar el PIN de autorización rápida" },
        { status: 403 }
      );
    }

    if (isChangingPassword || (isChangingUsername && session.role !== "SUPER_ADMIN")) {
      if (!currentUser) {
        return NextResponse.json(
          { success: false, message: "Usuario en sesión no encontrado" },
          { status: 404 }
        );
      }

      if (!currentPassword) {
        return NextResponse.json(
          { success: false, message: "Debes ingresar tu contraseña actual para modificar credenciales" },
          { status: 400 }
        );
      }

      const isValidCurrent = await comparePassword(currentPassword, currentUser.passwordHash);
      if (!isValidCurrent) {
        return NextResponse.json(
          { success: false, message: "La contraseña actual es incorrecta" },
          { status: 400 }
        );
      }
    }

    if (isChangingUsername) {
      if (newUsername.length < 3) {
        return NextResponse.json(
          { success: false, message: "El nombre de usuario debe tener al menos 3 caracteres" },
          { status: 400 }
        );
      }
      if (currentUser) {
        const duplicateUser = await prisma.user.findFirst({
          where: {
            email: { equals: newUsername, mode: "insensitive" },
            id: { not: currentUser.id },
          },
          select: { id: true },
        });
        if (duplicateUser) {
          return NextResponse.json(
            { success: false, message: "Ese nombre de usuario ya está en uso por otra cuenta" },
            { status: 400 }
          );
        }
      }
    }

    if (isChangingPassword && newPassword.length < 8) {
      return NextResponse.json(
        { success: false, message: "La nueva contraseña debe tener al menos 8 caracteres" },
        { status: 400 }
      );
    }

    // 1. Actualización condicional de ajustes del restaurante en Base de Datos (sin sobrescribir campos omitidos)
    const updatedSettings = await prisma.restaurantSettings.upsert({
      where: { id: "default" },
      update: {
        ...(body.restaurantName !== undefined ? { name: body.restaurantName || "Pío Pío - Asadero y Restaurante" } : {}),
        ...(body.whatsappNumber !== undefined ? { whatsapp: body.whatsappNumber || "573001234567" } : {}),
        ...(body.phone !== undefined || body.whatsappNumber !== undefined
          ? { phone: body.phone || body.whatsappNumber || "573001234567" }
          : {}),
        ...(body.address !== undefined ? { address: body.address } : {}),
        ...(body.openingHours !== undefined ? { schedule: body.openingHours } : {}),
        ...(body.wifiSsid !== undefined ? { wifiSsid: body.wifiSsid } : {}),
        ...(body.wifiPassword !== undefined ? { wifiPassword: body.wifiPassword } : {}),
        ...(body.totalTables !== undefined ? { totalTables: body.totalTables } : {}),
        ...(body.logoUrl !== undefined ? { logoUrl: body.logoUrl } : {}),
        ...(body.facebookUrl !== undefined ? { facebookUrl: body.facebookUrl } : {}),
        ...(body.instagramUrl !== undefined ? { instagramUrl: body.instagramUrl } : {}),
        ...(body.websiteUrl !== undefined ? { websiteUrl: body.websiteUrl } : {}),
        ...(headerImagesStr !== undefined ? { headerImages: headerImagesStr } : {}),
        ...(body.headerTagline !== undefined ? { headerTagline: body.headerTagline } : {}),
        ...(body.headerDescription !== undefined ? { headerDescription: body.headerDescription } : {}),
        ...(hashedAdminPin ? { adminPin: hashedAdminPin } : {}),
      },
      create: {
        id: "default",
        name: body.restaurantName || "Pío Pío - Asadero y Restaurante",
        whatsapp: body.whatsappNumber || "573001234567",
        phone: body.phone || body.whatsappNumber || "573001234567",
        address: body.address || "",
        schedule: body.openingHours || "",
        wifiSsid: body.wifiSsid || "",
        wifiPassword: body.wifiPassword || "",
        logoUrl: body.logoUrl || "/logo-pio-pio.png",
        facebookUrl: body.facebookUrl || "",
        instagramUrl: body.instagramUrl || "",
        websiteUrl: body.websiteUrl || "",
        totalTables: body.totalTables,
        headerImages: headerImagesStr || JSON.stringify(defaultHeaderImages),
        headerTagline: body.headerTagline || "Asadero & Restaurante Tradicional",
        headerDescription: body.headerDescription || "El auténtico sabor a la brasa, broaster y platos típicos",
        ...(hashedAdminPin ? { adminPin: hashedAdminPin } : {}),
      },
    });

    if (currentUser && (isChangingUsername || isChangingPassword)) {
      const userUpdateData: { email?: string; name?: string; passwordHash?: string } = {};
      if (isChangingUsername && newUsername.length >= 3) {
        userUpdateData.email = newUsername;
        userUpdateData.name = newUsername;
      }
      if (isChangingPassword) {
        userUpdateData.passwordHash = await hashPassword(newPassword);
      }

      if (Object.keys(userUpdateData).length > 0) {
        await prisma.user.update({
          where: { id: currentUser.id },
          data: userUpdateData,
        });
      }
    }

    revalidatePath("/");
    revalidatePath("/menu");
    revalidateTag("public-menu", { expire: 0 });

    return NextResponse.json({
      success: true,
      data: {
        restaurantName: updatedSettings.name,
        whatsappNumber: updatedSettings.whatsapp,
        phone: updatedSettings.phone,
        address: updatedSettings.address,
        openingHours: updatedSettings.schedule,
        wifiSsid: updatedSettings.wifiSsid,
        wifiPassword: updatedSettings.wifiPassword,
        headerImages: parseImages(updatedSettings.headerImages),
        headerTagline: updatedSettings.headerTagline || "Asadero & Restaurante Tradicional",
        headerDescription: updatedSettings.headerDescription || "El auténtico sabor a la brasa, broaster y platos típicos",
        adminPinConfigured: Boolean(updatedSettings.adminPin),
      },
      message: "Ajustes guardados correctamente en la base de datos",
    });
  } catch (error) {
    console.error("Error al guardar ajustes:", error);
    return NextResponse.json(
      { success: false, data: null, message: "Error al guardar ajustes" },
      { status: 500 }
    );
  }
}
