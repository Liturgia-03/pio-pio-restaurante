import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { comparePin, getSessionUser, hashPassword, hashPin } from "@/lib/auth";
import { staffPatchSchema, staffPostSchema } from "@/lib/validations";

export const dynamic = "force-dynamic";

async function isWaiterPinTaken(pin: string, excludeWaiterId?: string): Promise<boolean> {
  const waiters = await prisma.waiter.findMany({
    where: excludeWaiterId ? { id: { not: excludeWaiterId } } : undefined,
    select: { id: true, pin: true },
  });
  for (const w of waiters) {
    if (await comparePin(pin, w.pin)) {
      return true;
    }
  }
  return false;
}

// GET: Obtener lista de personal (exclusivo SUPER_ADMIN, sin exponer PINs en texto plano ni hashes)
export async function GET() {
  try {
    const session = await getSessionUser();
    if (!session || session.role !== "SUPER_ADMIN") {
      return NextResponse.json(
        { success: false, message: "No autorizado. Exclusivo para Super Admin.", error: "Forbidden" },
        { status: 403 }
      );
    }

    const [users, waiters, settings] = await Promise.all([
      prisma.user.findMany({
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          createdAt: true,
        },
        orderBy: { createdAt: "asc" },
      }),
      prisma.waiter.findMany({
        select: {
          id: true,
          name: true,
          isActive: true,
          createdAt: true,
        },
        orderBy: { createdAt: "asc" },
      }),
      prisma.restaurantSettings.findFirst({
        select: { adminPin: true },
      }),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        users,
        waiters,
        adminPinConfigured: Boolean(settings?.adminPin),
      },
    });
  } catch (error) {
    console.error("Error al obtener lista de personal:", error);
    return NextResponse.json(
      { success: false, message: "Error al obtener personal" },
      { status: 500 }
    );
  }
}

// POST: Crear nuevo cajero/administrador o mesero
export async function POST(request: Request) {
  try {
    const session = await getSessionUser();
    if (!session || session.role !== "SUPER_ADMIN") {
      return NextResponse.json(
        { success: false, message: "Acción reservada exclusivamente para el Super Admin." },
        { status: 403 }
      );
    }

    const rawBody = await request.json().catch(() => null);
    const parsed = staffPostSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.issues[0]?.message || "Datos inválidos." },
        { status: 400 }
      );
    }

    const data = parsed.data;

    if (data.action === "CREATE_USER") {
      const { username, name, password, role } = data;

      const existing = await prisma.user.findFirst({
        where: {
          OR: [
            { email: { equals: username, mode: "insensitive" } },
            { name: { equals: username, mode: "insensitive" } },
          ],
        },
      });

      if (existing) {
        return NextResponse.json(
          { success: false, message: "Ya existe un usuario con este nombre o correo." },
          { status: 400 }
        );
      }

      const passwordHash = await hashPassword(password);
      const newUser = await prisma.user.create({
        data: {
          email: username,
          name: (name || username).trim(),
          passwordHash,
          role,
        },
        select: { id: true, email: true, name: true, role: true, createdAt: true },
      });

      return NextResponse.json({
        success: true,
        message: `Usuario ${newUser.email} creado exitosamente como ${newUser.role}.`,
        data: newUser,
      });
    }

    if (data.action === "CREATE_WAITER") {
      const { name, pin } = data;

      if (await isWaiterPinTaken(pin)) {
        return NextResponse.json(
          { success: false, message: "Este PIN ya está asignado a otro mesero. Elige uno diferente." },
          { status: 400 }
        );
      }

      const hashedPin = await hashPin(pin);
      const newWaiter = await prisma.waiter.create({
        data: {
          name,
          pin: hashedPin,
          isActive: true,
        },
        select: { id: true, name: true, isActive: true, createdAt: true },
      });

      return NextResponse.json({
        success: true,
        message: `Mesero ${newWaiter.name} registrado con éxito.`,
        data: newWaiter,
      });
    }

    return NextResponse.json({ success: false, message: "Acción no reconocida." }, { status: 400 });
  } catch (error) {
    console.error("Error en staff POST:", error);
    return NextResponse.json(
      { success: false, message: "Error al procesar solicitud" },
      { status: 500 }
    );
  }
}

// PATCH: Actualizar credenciales, roles, meseros o PIN de auditoría
export async function PATCH(request: Request) {
  try {
    const session = await getSessionUser();
    if (!session || session.role !== "SUPER_ADMIN") {
      return NextResponse.json(
        { success: false, message: "Acción reservada exclusivamente para el Super Admin." },
        { status: 403 }
      );
    }

    const rawBody = await request.json().catch(() => null);
    const parsed = staffPatchSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.issues[0]?.message || "Datos inválidos." },
        { status: 400 }
      );
    }

    const data = parsed.data;

    if (data.action === "UPDATE_USER_PASSWORD") {
      const { userId, newPassword } = data;

      const passwordHash = await hashPassword(newPassword);
      await prisma.user.update({
        where: { id: userId },
        data: { passwordHash },
      });

      return NextResponse.json({
        success: true,
        message: "Contraseña actualizada exitosamente.",
      });
    }

    if (data.action === "UPDATE_WAITER") {
      const { waiterId, name, pin, isActive } = data;

      const updateData: { name?: string; pin?: string; isActive?: boolean } = {};
      if (name !== undefined) {
        updateData.name = name;
      }
      if (pin !== undefined && pin !== "") {
        if (await isWaiterPinTaken(pin, waiterId)) {
          return NextResponse.json(
            { success: false, message: "Este PIN ya está asignado a otro mesero." },
            { status: 400 }
          );
        }
        updateData.pin = await hashPin(pin);
      }
      if (isActive !== undefined) updateData.isActive = isActive;

      const updated = await prisma.waiter.update({
        where: { id: waiterId },
        data: updateData,
        select: { id: true, name: true, isActive: true, createdAt: true },
      });

      return NextResponse.json({
        success: true,
        message: `Mesero ${updated.name} actualizado exitosamente.`,
        data: updated,
      });
    }

    if (data.action === "UPDATE_ADMIN_PIN") {
      const cleanPin = data.newPin;

      const hashedPin = await hashPin(cleanPin);
      const settings = await prisma.restaurantSettings.findFirst();
      if (settings) {
        await prisma.restaurantSettings.update({
          where: { id: settings.id },
          data: { adminPin: hashedPin },
        });
      } else {
        await prisma.restaurantSettings.create({
          data: { adminPin: hashedPin },
        });
      }

      return NextResponse.json({
        success: true,
        message: "PIN de auditoría actualizado y cifrado correctamente.",
      });
    }

    return NextResponse.json({ success: false, message: "Acción no reconocida." }, { status: 400 });
  } catch (error) {
    console.error("Error en staff PATCH:", error);
    return NextResponse.json(
      { success: false, message: "Error al actualizar" },
      { status: 500 }
    );
  }
}

// DELETE: Eliminar un usuario o mesero
export async function DELETE(request: Request) {
  try {
    const session = await getSessionUser();
    if (!session || session.role !== "SUPER_ADMIN") {
      return NextResponse.json(
        { success: false, message: "Acción reservada exclusivamente para el Super Admin." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");
    const waiterId = searchParams.get("waiterId");

    if (userId) {
      if (userId === session.userId) {
        return NextResponse.json(
          { success: false, message: "No puedes eliminar tu propia cuenta de Super Admin en uso." },
          { status: 400 }
        );
      }

      await prisma.user.delete({ where: { id: userId } });
      return NextResponse.json({ success: true, message: "Usuario eliminado exitosamente." });
    }

    if (waiterId) {
      await prisma.tableSession.updateMany({
        where: { waiterId },
        data: { waiterId: null },
      });
      await prisma.waiter.delete({ where: { id: waiterId } });
      return NextResponse.json({ success: true, message: "Mesero eliminado exitosamente." });
    }

    return NextResponse.json({ success: false, message: "Parámetro no especificado." }, { status: 400 });
  } catch (error) {
    console.error("Error en staff DELETE:", error);
    return NextResponse.json(
      { success: false, message: "Error al eliminar" },
      { status: 500 }
    );
  }
}
