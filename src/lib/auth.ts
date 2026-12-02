import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcrypt";
import { cookies } from "next/headers";

export const COOKIE_NAME = "asadero_admin_token";
export const WAITER_COOKIE_NAME = "asadero_waiter_token";

function getJwtSecretKey(): Uint8Array {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret) {
    throw new Error("La variable de entorno JWT_SECRET es obligatoria y no está configurada.");
  }
  return new TextEncoder().encode(secret);
}

export interface TokenPayload {
  userId: string;
  email: string;
  role: string;
  name: string;
}

export interface WaiterTokenPayload {
  waiterId: string;
  name: string;
  role: "WAITER";
}

export type StaffSession =
  | { type: "ADMIN"; user: TokenPayload }
  | { type: "WAITER"; waiter: WaiterTokenPayload };

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function isPinHashed(storedPin: string | null | undefined): boolean {
  if (!storedPin) return false;
  return storedPin.startsWith("$2a$") || storedPin.startsWith("$2b$") || storedPin.startsWith("$2y$");
}

export async function hashPin(pin: string): Promise<string> {
  return bcrypt.hash(pin.trim(), 10);
}

export async function comparePin(plainPin: string, storedPin: string | null | undefined): Promise<boolean> {
  if (!plainPin || !storedPin) return false;
  const trimmed = plainPin.trim();
  if (isPinHashed(storedPin)) {
    return bcrypt.compare(trimmed, storedPin);
  }
  return trimmed === storedPin.trim();
}

export async function signToken(payload: TokenPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getJwtSecretKey());
}

export async function verifyToken(token: string): Promise<TokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecretKey(), {
      algorithms: ["HS256"],
    });
    if (!payload.userId || !payload.role) {
      return null;
    }
    return {
      userId: String(payload.userId),
      email: String(payload.email || ""),
      role: String(payload.role),
      name: String(payload.name || ""),
    };
  } catch {
    return null;
  }
}

export async function signWaiterToken(payload: WaiterTokenPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("16h")
    .sign(getJwtSecretKey());
}

export async function verifyWaiterToken(token: string): Promise<WaiterTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecretKey(), {
      algorithms: ["HS256"],
    });
    if (payload.role !== "WAITER" || !payload.waiterId) {
      return null;
    }
    return {
      waiterId: String(payload.waiterId),
      name: String(payload.name || "Mesero"),
      role: "WAITER",
    };
  } catch {
    return null;
  }
}

export async function getSessionUser(): Promise<TokenPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyToken(token);
}

/**
 * Verifica que exista una sesión administrativa válida (ADMIN o SUPER_ADMIN) dentro del propio route handler.
 */
export async function requireAdminUser(
  allowedRoles: ReadonlyArray<string> = ["ADMIN", "SUPER_ADMIN"]
): Promise<TokenPayload | null> {
  const session = await getSessionUser();
  if (!session || !allowedRoles.includes(session.role)) {
    return null;
  }
  return session;
}

export async function getWaiterSession(): Promise<WaiterTokenPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(WAITER_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyWaiterToken(token);
}

export async function getStaffSession(): Promise<StaffSession | null> {
  const admin = await getSessionUser();
  if (admin) {
    return { type: "ADMIN", user: admin };
  }
  const waiter = await getWaiterSession();
  if (waiter) {
    return { type: "WAITER", waiter };
  }
  return null;
}
