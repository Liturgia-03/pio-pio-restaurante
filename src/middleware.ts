import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

const COOKIE_NAME = "asadero_admin_token";
const WAITER_COOKIE_NAME = "asadero_waiter_token";

function getJwtSecretKey(): Uint8Array | null {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret) return null;
  return new TextEncoder().encode(secret);
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const method = request.method.toUpperCase();
  const key = getJwtSecretKey();

  const adminToken = request.cookies.get(COOKIE_NAME)?.value;
  const waiterToken = request.cookies.get(WAITER_COOKIE_NAME)?.value;

  let isAdminValid = false;
  let userRole: string | null = null;
  if (adminToken && key) {
    try {
      const { payload } = await jwtVerify(adminToken, key, { algorithms: ["HS256"] });
      if (payload.userId && payload.role) {
        isAdminValid = true;
        userRole = String(payload.role);
      }
    } catch {
      isAdminValid = false;
    }
  }

  let isWaiterValid = false;
  if (waiterToken && key) {
    try {
      const { payload } = await jwtVerify(waiterToken, key, { algorithms: ["HS256"] });
      if (payload.role === "WAITER" && payload.waiterId) {
        isWaiterValid = true;
      }
    } catch {
      isWaiterValid = false;
    }
  }

  // 1. Endpoint de subida de imágenes: exclusivo de Administradores autenticados
  if (pathname === "/api/upload" || pathname.startsWith("/api/upload/")) {
    if (!isAdminValid) {
      return NextResponse.json(
        { success: false, data: null, message: "No autorizado. Inicia sesión como administrador." },
        { status: 401 }
      );
    }
    return NextResponse.next();
  }

  // 2. Rutas operativas de mesas (/api/tables/*)
  if (pathname.startsWith("/api/tables")) {
    // Excepciones explícitas para comensales QR (la ruta /api/tables/order valida precios contra BD)
    if (pathname === "/api/tables/order" && method === "POST") {
      return NextResponse.next();
    }
    if (/^\/api\/tables\/[^/]+\/bill-request$/.test(pathname) && method === "POST") {
      return NextResponse.next();
    }

    // Cobro definitivo y anulación de ítems: exclusivos de Admin/SuperAdmin
    const isAdminOnlyTableAction =
      /^\/api\/tables\/[^/]+\/checkout$/.test(pathname) ||
      /^\/api\/tables\/items\/[^/]+\/cancel$/.test(pathname);

    if (isAdminOnlyTableAction) {
      if (!isAdminValid) {
        return NextResponse.json(
          { success: false, data: null, message: "Acción exclusiva de caja/administración." },
          { status: 401 }
        );
      }
      return NextResponse.next();
    }

    // Resto de rutas de mesas (/api/tables, confirm, deliver, transfer, assign-waiter): Admin o Mesero
    if (!isAdminValid && !isWaiterValid) {
      return NextResponse.json(
        { success: false, data: null, message: "No autorizado. Inicia sesión como personal." },
        { status: 401 }
      );
    }
    return NextResponse.next();
  }

  // 3. Rutas de API administrativas (/api/admin/*)
  if (pathname.startsWith("/api/admin")) {
    if (pathname === "/api/admin/auth/login" || pathname === "/api/admin/auth/logout") {
      return NextResponse.next();
    }
    if (!isAdminValid) {
      return NextResponse.json(
        { success: false, data: null, message: "No autorizado. Token inválido o ausente." },
        { status: 401 }
      );
    }
    if (pathname.startsWith("/api/admin/owner") && userRole !== "SUPER_ADMIN") {
      return NextResponse.json(
        { success: false, data: null, message: "Acceso reservado exclusivamente para el Super Admin." },
        { status: 403 }
      );
    }
    return NextResponse.next();
  }

  // 4. Rutas de páginas administrativas (/admin/*)
  if (pathname.startsWith("/admin")) {
    const isLoginPage = pathname === "/admin/login";

    if (!isAdminValid && !isLoginPage) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin/login";
      return NextResponse.redirect(url);
    }

    if (isAdminValid && isLoginPage) {
      const url = request.nextUrl.clone();
      url.pathname = userRole === "SUPER_ADMIN" ? "/admin/owner" : "/admin/dashboard";
      return NextResponse.redirect(url);
    }

    // Separación estricta de rutas por rol
    if (isAdminValid) {
      if (userRole === "SUPER_ADMIN") {
        const allowedOwnerPaths = ["/admin/owner", "/admin/caja", "/admin/settings"];
        const isAllowed = allowedOwnerPaths.some(
          (p) => pathname === p || pathname.startsWith(p + "/")
        );
        if (!isAllowed) {
          const url = request.nextUrl.clone();
          url.pathname = "/admin/owner";
          return NextResponse.redirect(url);
        }
      }

      if (userRole === "ADMIN" && pathname.startsWith("/admin/owner")) {
        const url = request.nextUrl.clone();
        url.pathname = "/admin/dashboard";
        return NextResponse.redirect(url);
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/api/admin/:path*",
    "/api/upload",
    "/api/tables/:path*",
  ],
};
