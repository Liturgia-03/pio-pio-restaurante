import prisma from "@/lib/prisma";
import { comparePassword, comparePin, getSessionUser, hashPin, isPinHashed } from "@/lib/auth";

export interface VerifyAuthResult {
  authorized: boolean;
  username: string;
  error?: string;
}

/**
 * Valida un PIN de 4 dígitos o una contraseña de Administrador
 */
export async function verifyAdminAuthorization(
  pinOrPassword: string
): Promise<VerifyAuthResult> {
  const secret = (pinOrPassword || "").trim();

  if (!secret) {
    return {
      authorized: false,
      username: "",
      error: "El PIN o contraseña de Administrador es obligatorio",
    };
  }

  try {
    // 1. Obtener ajustes del asadero para chequear el PIN administrativo rápido (soporta bcrypt y migración legacy)
    const settings = await prisma.restaurantSettings.findUnique({
      where: { id: "default" },
    });

    const configuredPin = settings?.adminPin?.trim() || "";

    if (configuredPin && (await comparePin(secret, configuredPin))) {
      // Migración perezosa si aún estaba guardado en texto plano en BD
      if (settings && settings.adminPin && !isPinHashed(settings.adminPin)) {
        const hashed = await hashPin(secret);
        await prisma.restaurantSettings.update({
          where: { id: "default" },
          data: { adminPin: hashed },
        }).catch(() => null);
      }

      const session = await getSessionUser().catch(() => null);
      return {
        authorized: true,
        username: session?.name || "Administrador (vía PIN)",
      };
    }

    // 2. Verificar contra los administradores autorizados:
    // si existe al menos un SUPER_ADMIN o PIN maestro configurado, solo SUPER_ADMIN aprueba por contraseña;
    // en entornos iniciales sin SUPER_ADMIN ni adminPin, se mantiene fallback al ADMIN existente.
    const superAdmins = await prisma.user.findMany({
      where: { role: "SUPER_ADMIN" },
    });

    for (const superAdmin of superAdmins) {
      const match = await comparePassword(secret, superAdmin.passwordHash);
      if (match) {
        return {
          authorized: true,
          username: superAdmin.name || superAdmin.email || "Super Admin",
        };
      }
    }

    const adminUsers =
      superAdmins.length === 0 && !configuredPin
        ? await prisma.user.findMany({ where: { role: "ADMIN" } })
        : [];

    for (const admin of adminUsers) {
      const match = await comparePassword(secret, admin.passwordHash);
      if (match) {
        return {
          authorized: true,
          username: admin.name || admin.email || "Administrador",
        };
      }
    }

    // 3. Fallback inicial solo si aún no existen administradores en la base de datos
    if (
      superAdmins.length === 0 &&
      adminUsers.length === 0 &&
      process.env.ADMIN_INITIAL_PASSWORD &&
      secret === process.env.ADMIN_INITIAL_PASSWORD
    ) {
      return {
        authorized: true,
        username: "Admin Maestro (Credencial)",
      };
    }

    return {
      authorized: false,
      username: "",
      error: "PIN o contraseña de Administrador incorrecto",
    };
  } catch (error) {
    console.error("Error al verificar autorización de admin:", error);
    return {
      authorized: false,
      username: "",
      error: "Error al verificar autorización",
    };
  }
}

/**
 * Registra una acción sensible en el historial inmutable de auditoría
 */
export async function logAuditEvent({
  action,
  description,
  reason,
  approvedBy,
  targetId,
  targetType,
  previousData,
  newData,
}: {
  action: string;
  description: string;
  reason: string;
  approvedBy: string;
  targetId?: string | null;
  targetType?: string | null;
  previousData?: unknown;
  newData?: unknown;
}) {
  try {
    return await prisma.auditLog.create({
      data: {
        action,
        description,
        reason: reason.trim(),
        approvedBy: approvedBy || "Admin",
        targetId: targetId || null,
        targetType: targetType || null,
        previousData: previousData ? JSON.stringify(previousData) : null,
        newData: newData ? JSON.stringify(newData) : null,
      },
    });
  } catch (error) {
    console.error("Error al registrar evento de auditoría:", error);
    return null;
  }
}
