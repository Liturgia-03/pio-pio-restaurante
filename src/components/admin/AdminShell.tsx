"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { AdminNavSidebar } from "@/components/admin/AdminNavSidebar";
import { AdminBarraDrawer } from "@/components/admin/AdminBarraDrawer";
import { AdminMobileDrawer } from "@/components/admin/AdminMobileDrawer";
import { AdminBottomBar } from "@/components/admin/AdminBottomBar";
import { AdminHeader } from "@/components/admin/AdminHeader";

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [drawerPathname, setDrawerPathname] = useState<string | null>(null);
  const drawerOpen = drawerPathname === pathname;
  const [userRole, setUserRole] = useState<string | null>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("pio_user_role") || null;
    }
    return null;
  });

  // Consultar el rol del usuario autenticado actual y refrescar ante cambios de ruta
  useEffect(() => {
    if (pathname === "/admin/login") {
      if (typeof window !== "undefined") {
        localStorage.removeItem("pio_user_role");
      }
      return;
    }

    let isMounted = true;
    fetch("/api/admin/auth/me", { cache: "no-store" })
      .then((res) => res.json())
      .then((json) => {
        if (!isMounted) return;
        if (json.success && json.data?.role) {
          setUserRole(json.data.role);
          if (typeof window !== "undefined") {
            localStorage.setItem("pio_user_role", json.data.role);
          }
        } else {
          setUserRole(null);
          if (typeof window !== "undefined") {
            localStorage.removeItem("pio_user_role");
          }
        }
      })
      .catch(() => {
        if (!isMounted) return;
        setUserRole(null);
      });

    return () => {
      isMounted = false;
    };
  }, [pathname]);

  const effectiveUserRole = pathname === "/admin/login" ? null : userRole;

  const handleOpenDrawer = () => {
    if (typeof window !== "undefined") {
      window.history.pushState({ pioAdminDrawer: true }, "");
    }
    setDrawerPathname(pathname);
  };

  if (pathname === "/admin/login") {
    return <div className="min-h-screen bg-[#0f1115] text-gray-100">{children}</div>;
  }

  // Título según la ruta (en mayúsculas)
  let pageTitle = "DASHBOARD";
  if (pathname.includes("/admin/owner")) pageTitle = "PANEL EJECUTIVO DEL DUEÑO";
  else if (pathname.includes("/admin/dishes/new")) pageTitle = "NUEVO PLATO";
  else if (pathname.includes("/admin/dishes")) pageTitle = "GESTIÓN DE PLATOS";
  else if (pathname.includes("/admin/categories")) pageTitle = "CATEGORÍAS";
  else if (pathname.includes("/admin/promo-modal")) pageTitle = "AJUSTES MENÚ";
  else if (pathname.includes("/admin/qr")) pageTitle = "CÓDIGOS QR MESAS";
  else if (pathname.includes("/admin/settings")) pageTitle = "AJUSTES ASADERO";
  else if (pathname.includes("/admin/caja")) pageTitle = "CAJA & CONTABILIDAD";
  else if (pathname.includes("/admin/barra")) pageTitle = "BARRA RÁPIDA & MOSTRADOR";
  else if (pathname.includes("/admin/tables")) pageTitle = "CONTROL DE MESAS Y CAJA";

  const isSuperAdmin = effectiveUserRole === "SUPER_ADMIN" || pathname.startsWith("/admin/owner");
  const effectiveRole = isSuperAdmin ? "SUPER_ADMIN" : effectiveUserRole;

  return (
    <div className="min-h-screen bg-[#0f1115] text-gray-100 flex flex-col md:flex-row">
      <AdminNavSidebar userRole={effectiveRole} />

      {/* Barra de Pedidos Rápidos y Mostrador: solo para personal operativo (no Super Admin) */}
      {!isSuperAdmin && <AdminBarraDrawer />}

      <AdminMobileDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerPathname(null)}
        userRole={effectiveRole}
      />

      <div className="flex-1 md:pl-64 flex flex-col min-h-screen pb-20 md:pb-6">
        <AdminHeader
          title={pageTitle}
          onOpenDrawer={handleOpenDrawer}
        />
        <main
          key={pathname}
          className="flex-1 p-4 sm:p-6 max-w-5xl w-full mx-auto animate-[fadeInUpSoft_0.32s_cubic-bezier(0.16,1,0.3,1)_both]"
        >
          {children}
        </main>
      </div>

      <AdminBottomBar userRole={effectiveRole} />
    </div>
  );
}
