"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  WalletCards,
  TrendingUp,
  TrendingDown,
  Clock,
  CheckCircle2,
  PlusCircle,
  RefreshCw,
  Banknote,
  ShieldAlert,
} from "lucide-react";
import { toast } from "sonner";
import {
  formatPrice,
  formatDateTime,
  formatTime,
  formatDate,
  getBogotaDateString,
} from "@/lib/formatters";
import { useBodyScrollLock } from "@/lib/use-body-scroll-lock";
import { AdminAuthModal } from "./AdminAuthModal";
import {
  downloadTicketImage,
  shareTicketImage,
  type ExpenseItemForTicket,
} from "@/lib/ticket-image-generator";
import { CajaShiftTab } from "./caja/CajaShiftTab";
import { CajaExpensesTab } from "./caja/CajaExpensesTab";
import { CajaReportsTab } from "./caja/CajaReportsTab";
import { CajaAuditTab } from "./caja/CajaAuditTab";
import { CajaModals } from "./caja/CajaModals";
import { buildShiftTicketText, resolveShiftExpenses } from "./caja/ticket-helpers";
import type {
  AccountingPeriod,
  AuditLogItem,
  CajaAuthModalConfig,
  CajaTab,
  CashShiftData,
  ExpenseItem,
  InterShiftSummary,
  LiveShiftData,
  ReportData,
} from "./caja/types";

interface ShiftApiResponse {
  activeShift: CashShiftData | null;
  liveData: LiveShiftData | null;
  recentClosedShifts: CashShiftData[];
  interShiftSummary: InterShiftSummary | null;
}

const CAJA_TABS: CajaTab[] = ["shift", "expenses", "reports", "audit"];

export function AdminCajaView() {
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<CajaTab>("shift");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isExportingTicket, setIsExportingTicket] = useState(false);

  const tabContainerRef = React.useRef<HTMLDivElement>(null);
  const tabButtonRefs = React.useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    const btn = tabButtonRefs.current[activeTab];
    const container = tabContainerRef.current;
    if (btn && container) {
      btn.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
    }
  }, [activeTab]);

  const currentTabIndex = CAJA_TABS.indexOf(activeTab);
  const handleNextTab = useCallback(() => {
    if (currentTabIndex < CAJA_TABS.length - 1) {
      setActiveTab(CAJA_TABS[currentTabIndex + 1]);
    }
  }, [currentTabIndex]);

  const handlePrevTab = useCallback(() => {
    if (currentTabIndex > 0) {
      setActiveTab(CAJA_TABS[currentTabIndex - 1]);
    }
  }, [currentTabIndex]);

  const touchStartPos = React.useRef<{ x: number; y: number } | null>(null);
  const isHorizontalSwipe = React.useRef<boolean | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartPos.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    isHorizontalSwipe.current = null;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!touchStartPos.current) return;
    const dx = Math.abs(e.touches[0].clientX - touchStartPos.current.x);
    const dy = Math.abs(e.touches[0].clientY - touchStartPos.current.y);
    if (isHorizontalSwipe.current === null && (dx > 8 || dy > 8)) {
      isHorizontalSwipe.current = dx > dy;
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartPos.current || !isHorizontalSwipe.current) {
      touchStartPos.current = null;
      isHorizontalSwipe.current = null;
      return;
    }
    const diffX = touchStartPos.current.x - e.changedTouches[0].clientX;
    if (Math.abs(diffX) > 60) {
      if (diffX > 0) handleNextTab();
      else handlePrevTab();
    }
    touchStartPos.current = null;
    isHorizontalSwipe.current = null;
  };

  const [auditActionFilter, setAuditActionFilter] = useState<string>("ALL");
  const [showClearHistoryModal, setShowClearHistoryModal] = useState(false);
  const [clearStartDate, setClearStartDate] = useState(() => getBogotaDateString(new Date(Date.now() - 86400000)));
  const [clearEndDate, setClearEndDate] = useState(() => getBogotaDateString());
  const [clearIncludeExpenses, setClearIncludeExpenses] = useState(false);

  const [authModalConfig, setAuthModalConfig] = useState<CajaAuthModalConfig | null>(null);

  const [selectedExpenseCat, setSelectedExpenseCat] = useState<string>("ALL");
  const [expensePeriod, setExpensePeriod] = useState<AccountingPeriod>("day");
  const [expenseCustomDate, setExpenseCustomDate] = useState(() => getBogotaDateString());
  const [expenseStartDate, setExpenseStartDate] = useState(() => getBogotaDateString(new Date(Date.now() - 86400000 * 7)));
  const [expenseEndDate, setExpenseEndDate] = useState(() => getBogotaDateString());

  const [reportPeriod, setReportPeriod] = useState<AccountingPeriod>("day");
  const [customDate, setCustomDate] = useState(() => getBogotaDateString());
  const [customStartDate, setCustomStartDate] = useState(() => getBogotaDateString(new Date(Date.now() - 86400000 * 7)));
  const [customEndDate, setCustomEndDate] = useState(() => getBogotaDateString());

  const [showOpenModal, setShowOpenModal] = useState(false);
  const [openInitialCash, setOpenInitialCash] = useState<number>(100000);
  const [openCajeroName, setOpenCajeroName] = useState<string>("Admin en Caja");
  const [openNotes, setOpenNotes] = useState<string>("");

  const [showCloseModal, setShowCloseModal] = useState(false);
  const [countedCash, setCountedCash] = useState<number>(0);
  const [baseLeftForNext, setBaseLeftForNext] = useState<number>(0);
  const [closeNotes, setCloseNotes] = useState<string>("");

  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [expCategory, setExpCategory] = useState<string>("CARBON_GAS");
  const [expDescription, setExpDescription] = useState<string>("");
  const [expAmount, setExpAmount] = useState<number>(0);
  const [expPaymentMethod, setExpPaymentMethod] = useState<"CASH" | "TRANSFER">("CASH");
  const [expResponsible, setExpResponsible] = useState<string>("Admin en Caja");
  const [expReceipt, setExpReceipt] = useState<string>("");
  const [printShift, setPrintShift] = useState<CashShiftData | null>(null);

  const isAnyCajaModalOpen = Boolean(
    showOpenModal ||
      showCloseModal ||
      showExpenseModal ||
      showClearHistoryModal ||
      authModalConfig ||
      printShift
  );
  useBodyScrollLock(isAnyCajaModalOpen);

  // Queries React Query
  const shiftQuery = useQuery<ShiftApiResponse>({
    queryKey: ["caja-shift"],
    queryFn: async () => {
      const res = await fetch("/api/admin/caja/shift");
      const json = await res.json();
      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.message || "Error al consultar turno de caja");
      }
      return json.data as ShiftApiResponse;
    },
    refetchInterval: (query) =>
      activeTab === "shift" && query.state.data?.activeShift ? 15000 : false,
    refetchIntervalInBackground: false,
  });

  const expensesQuery = useQuery<ExpenseItem[]>({
    queryKey: ["caja-expenses", expensePeriod, expenseCustomDate, expenseStartDate, expenseEndDate],
    queryFn: async () => {
      let url = `/api/admin/caja/expenses?period=${expensePeriod}`;
      if (expensePeriod === "custom") {
        url += `&startDate=${expenseStartDate}&endDate=${expenseEndDate}`;
      } else {
        url += `&date=${expenseCustomDate}`;
      }
      const res = await fetch(url);
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Error al cargar gastos");
      }
      return (json.data || []) as ExpenseItem[];
    },
  });

  const reportsQuery = useQuery<ReportData | null>({
    queryKey: ["caja-reports", reportPeriod, customDate, customStartDate, customEndDate],
    enabled: activeTab === "reports",
    queryFn: async () => {
      let url = `/api/admin/caja/reports?period=${reportPeriod}`;
      if (reportPeriod === "custom") {
        url += `&startDate=${customStartDate}&endDate=${customEndDate}`;
      } else {
        url += `&date=${customDate}`;
      }
      const res = await fetch(url);
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Error al cargar reporte");
      }
      return (json.data || null) as ReportData | null;
    },
  });

  const auditQuery = useQuery<AuditLogItem[]>({
    queryKey: ["caja-audit", auditActionFilter],
    enabled: activeTab === "audit",
    queryFn: async () => {
      let url = "/api/admin/audit?limit=100";
      if (auditActionFilter !== "ALL") {
        url += `&action=${auditActionFilter}`;
      }
      const res = await fetch(url);
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Error al cargar auditoría");
      }
      return (json.data || []) as AuditLogItem[];
    },
  });

  const authMeQuery = useQuery<{ role?: string | null }>({
    queryKey: ["admin-auth-me"],
    staleTime: 60 * 1000,
    queryFn: async () => {
      const res = await fetch("/api/admin/auth/me", { cache: "no-store" });
      if (!res.ok) return {};
      const json = await res.json();
      return (json.data || {}) as { role?: string | null };
    },
  });
  const canClearHistory = authMeQuery.data?.role === "SUPER_ADMIN";

  const activeShift = shiftQuery.data?.activeShift ?? null;
  const liveData = shiftQuery.data?.liveData ?? null;
  const recentClosedShifts = shiftQuery.data?.recentClosedShifts ?? [];
  const interShiftSummary = shiftQuery.data?.interShiftSummary ?? null;
  const expensesList = useMemo(() => expensesQuery.data ?? [], [expensesQuery.data]);
  const reportData = reportsQuery.data ?? null;
  const auditLogs = auditQuery.data ?? [];

  const getShiftExpenses = useCallback(
    (shift: CashShiftData) => resolveShiftExpenses(shift, expensesList),
    [expensesList]
  );

  const generateTicketText = useCallback(
    (shift: CashShiftData) => buildShiftTicketText(shift, expensesList),
    [expensesList]
  );

  const handleDownloadTicket = useCallback(
    async (shift: CashShiftData) => {
      try {
        setIsExportingTicket(true);
        const expenses = getShiftExpenses(shift) as unknown as ExpenseItemForTicket[];
        await downloadTicketImage(shift, expenses);
        toast.success("🖼️ Comprobante descargado en imagen PNG de alta resolución.");
      } catch (e: unknown) {
        console.error("Error al generar imagen de tirilla, descargando como texto:", e);
        try {
          const text = generateTicketText(shift);
          const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
          const dateStr = getBogotaDateString(shift.closedAt || new Date());
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `Tirilla-Liquidacion-PioPio-${dateStr}.txt`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
          toast.success("Tirilla descargada en formato de texto.");
        } catch {
          toast.error("No se pudo descargar la tirilla.");
        }
      } finally {
        setIsExportingTicket(false);
      }
    },
    [getShiftExpenses, generateTicketText]
  );

  const handleShareTicket = useCallback(
    async (shift: CashShiftData) => {
      try {
        setIsExportingTicket(true);
        const expenses = getShiftExpenses(shift) as unknown as ExpenseItemForTicket[];
        const res = await shareTicketImage(shift, expenses);
        if (res.sharedAsFile) {
          toast.success("Comprobante gráfico compartido exitosamente.");
        } else {
          toast.info("🖼️ Imagen descargada en tu dispositivo para adjuntar.");
        }
      } catch (err: unknown) {
        console.error(err);
        try {
          const text = generateTicketText(shift);
          await navigator.clipboard.writeText(text);
          toast.success("📋 ¡Tirilla copiada al portapapeles! Lista para pegar.");
        } catch {
          toast.error("No se pudo compartir ni copiar la tirilla.");
        }
      } finally {
        setIsExportingTicket(false);
      }
    },
    [getShiftExpenses, generateTicketText]
  );

  const handleCopyTicketText = useCallback(
    async (shift: CashShiftData) => {
      try {
        await navigator.clipboard.writeText(generateTicketText(shift));
        toast.success("📋 Resumen copiado al portapapeles.");
      } catch {
        toast.error("No se pudo copiar al portapapeles.");
      }
    },
    [generateTicketText]
  );

  const handleWhatsAppShare = useCallback(
    (shift: CashShiftData) => {
      const text = generateTicketText(shift);
      window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, "_blank");
    },
    [generateTicketText]
  );

  const openShiftModalWithSuggestedBase = useCallback(() => {
    if (interShiftSummary?.suggestedInitialCash !== undefined) {
      setOpenInitialCash(interShiftSummary.suggestedInitialCash);
    }
    setShowOpenModal(true);
  }, [interShiftSummary]);

  const handleRequestReopenShift = (shift: CashShiftData) => {
    if (activeShift) {
      toast.error(
        `Ya existe un turno abierto actualmente (#${activeShift.id.slice(-4)}). Debes cerrarlo antes de reabrir este turno.`
      );
      return;
    }
    setAuthModalConfig({
      isOpen: true,
      title: "Reabrir Turno de Caja Liquidado",
      description: `El turno del ${formatDateTime(shift.openedAt)} volverá a estar ABIERTO. Podrás continuar registrando ventas y gastos en este turno.`,
      actionType: "REOPEN_SHIFT",
      payload: { shiftId: shift.id },
      confirmButtonText: "Autorizar y Reabrir Turno",
      confirmButtonColor: "amber",
      detailsBadge: `Turno #${shift.id.slice(-4)} • Ventas: ${formatPrice(
        (shift.totalSalesCash || 0) + (shift.totalSalesDigital || 0) + (shift.totalSalesCard || 0)
      )}`,
    });
  };

  const handleConfirmClearHistory = () => {
    if (!clearStartDate || !clearEndDate) {
      toast.error("Selecciona el rango de fechas para la limpieza");
      return;
    }
    setShowClearHistoryModal(false);
    setAuthModalConfig({
      isOpen: true,
      title: "Limpieza Masiva de Historial / Pruebas",
      description: `Se eliminarán permanentemente todas las cuentas cobradas entre el ${clearStartDate} y el ${clearEndDate}${
        clearIncludeExpenses ? " y sus gastos registrados" : ""
      }. Esta acción no se puede deshacer.`,
      actionType: "CLEAR_HISTORY",
      payload: {
        startDate: clearStartDate,
        endDate: clearEndDate,
        includeExpenses: clearIncludeExpenses,
      },
      confirmButtonText: "Autorizar y Purgar Datos",
      confirmButtonColor: "rose",
      detailsBadge: `PERÍODO: ${clearStartDate} al ${clearEndDate}${clearIncludeExpenses ? " (+ Gastos)" : ""}`,
    });
  };

  const handleOpenShift = async () => {
    if (openInitialCash < 0) {
      toast.error("La base inicial no puede ser negativa");
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/admin/caja/shift", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          initialCash: openInitialCash,
          openedBy: openCajeroName,
          notes: openNotes,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "No se pudo abrir el turno de caja");
      }
      toast.success(json.message);
      setShowOpenModal(false);
      await queryClient.invalidateQueries({ queryKey: ["caja-shift"] });
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Error al abrir turno");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCloseShift = async () => {
    if (!activeShift) return;
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/admin/caja/shift", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shiftId: activeShift.id,
          actualCash: countedCash,
          baseLeftForNext,
          closedBy: openCajeroName,
          notes: closeNotes,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Error al liquidar el turno");
      }
      toast.success(json.message);
      setShowCloseModal(false);
      setPrintShift(json.data);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["caja-shift"] }),
        queryClient.invalidateQueries({ queryKey: ["caja-reports"] }),
      ]);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Error al liquidar turno");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateExpense = async () => {
    if (!expDescription.trim() || expAmount <= 0) {
      toast.error("Ingresa una descripción y un monto válido");
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/admin/caja/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: expCategory,
          description: expDescription,
          amount: expAmount,
          paymentMethod: expPaymentMethod,
          responsible: expResponsible,
          receiptNumber: expReceipt,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Error al registrar el gasto");
      }
      toast.success(json.message);
      setShowExpenseModal(false);
      setExpDescription("");
      setExpAmount(0);
      setExpReceipt("");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["caja-expenses"] }),
        queryClient.invalidateQueries({ queryKey: ["caja-shift"] }),
      ]);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Error al registrar gasto");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteExpense = async (id: string) => {
    if (!confirm("¿Deseas eliminar este registro de gasto?")) return;
    try {
      const res = await fetch(`/api/admin/caja/expenses?id=${id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (json.success) {
        toast.success("Gasto eliminado");
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ["caja-expenses"] }),
          queryClient.invalidateQueries({ queryKey: ["caja-shift"] }),
        ]);
      } else {
        toast.error(json.message || "Error al eliminar");
      }
    } catch {
      toast.error("Error al procesar la solicitud");
    }
  };

  const liveDiff = useMemo(() => {
    const expected = liveData?.expectedCash || 0;
    return countedCash - expected;
  }, [countedCash, liveData]);

  const filteredExpenses = useMemo(() => {
    if (selectedExpenseCat === "ALL") return expensesList;
    return expensesList.filter((e) => e.category === selectedExpenseCat);
  }, [expensesList, selectedExpenseCat]);

  const expensesPeriodTotals = useMemo(() => {
    let total = 0;
    let totalCash = 0;
    let totalTransfer = 0;
    filteredExpenses.forEach((exp) => {
      const amt = Number(exp.amount) || 0;
      total += amt;
      if (exp.paymentMethod === "CASH") totalCash += amt;
      else totalTransfer += amt;
    });
    return {
      total,
      totalCash,
      totalTransfer,
      count: filteredExpenses.length,
    };
  }, [filteredExpenses]);

  return (
    <div className="w-full bg-[#101217] border border-gray-800/80 rounded-3xl flex flex-col shadow-2xl overflow-hidden min-h-[calc(100vh-140px)]">
      {/* Cabecera Principal */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between px-3 sm:px-6 py-2.5 sm:py-3.5 bg-[#14161f] border-b border-gray-800 gap-2.5 sm:gap-3">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-black font-black shadow-md shadow-amber-500/20 flex-shrink-0">
            <WalletCards className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.5]" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-xs sm:text-base font-black text-white truncate">
                Caja & Contabilidad
              </h1>
              {activeShift ? (
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-extrabold text-[9px] sm:text-[10px] border border-emerald-500/30 flex items-center gap-1 flex-shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  TURNO ABIERTO
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 font-extrabold text-[9px] sm:text-[10px] border border-rose-500/30 flex items-center gap-1 flex-shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
                  CAJA CERRADA
                </span>
              )}
            </div>
            <p className="text-[10px] sm:text-[11px] text-gray-400 truncate">
              {activeShift
                ? `Abierto por ${activeShift.openedBy} a las ${formatTime(activeShift.openedAt)} (${formatDate(activeShift.openedAt)}) • Base: ${formatPrice(activeShift.initialCash)} • Ventas: ${formatPrice(liveData?.totalSales || 0)}`
                : "No hay un turno de caja activo en este momento"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 w-full sm:w-auto justify-end">
          <button
            type="button"
            onClick={() => shiftQuery.refetch()}
            className="p-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white transition-all flex-shrink-0"
            title="Refrescar datos en vivo"
          >
            <RefreshCw className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${shiftQuery.isFetching ? "animate-spin" : ""}`} />
          </button>

          {activeShift ? (
            <>
              <button
                type="button"
                onClick={() => setShowExpenseModal(true)}
                className="flex-1 sm:flex-initial px-3 py-2 rounded-xl bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 font-bold text-xs border border-rose-800/50 flex items-center justify-center gap-1.5 active:scale-95 transition-all shadow-sm"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Registrar Gasto</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const expCash = liveData?.expectedCash || 0;
                  setCountedCash(expCash);
                  setBaseLeftForNext(Math.min(activeShift.initialCash, expCash));
                  setShowCloseModal(true);
                }}
                className="flex-1 sm:flex-initial px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black font-black text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-all shadow-md"
              >
                <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.5]" />
                <span className="truncate">Liquidar & Cerrar</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={openShiftModalWithSuggestedBase}
              className="w-full sm:w-auto px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-black font-black text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-all shadow-md"
            >
              <Banknote className="w-4 h-4 stroke-[2.5]" />
              <span>Abrir Turno de Caja</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div
        ref={tabContainerRef}
        className="flex items-center px-3 sm:px-6 border-b border-gray-800 bg-[#12141c] gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar scroll-smooth touch-pan-x select-none"
      >
        <button
          ref={(el) => { tabButtonRefs.current["shift"] = el; }}
          type="button"
          onClick={() => setActiveTab("shift")}
          className={`py-3 px-3.5 font-bold text-xs flex items-center gap-2 border-b-2 transition-all whitespace-nowrap flex-shrink-0 active:scale-95 ${
            activeTab === "shift"
              ? "border-amber-500 text-amber-400 font-black bg-amber-500/10 rounded-t-xl"
              : "border-transparent text-gray-400 hover:text-gray-200"
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>Turno & Arqueo en Vivo</span>
        </button>

        <button
          ref={(el) => { tabButtonRefs.current["expenses"] = el; }}
          type="button"
          onClick={() => setActiveTab("expenses")}
          className={`py-3 px-3.5 font-bold text-xs flex items-center gap-2 border-b-2 transition-all whitespace-nowrap flex-shrink-0 active:scale-95 ${
            activeTab === "expenses"
              ? "border-amber-500 text-amber-400 font-black bg-amber-500/10 rounded-t-xl"
              : "border-transparent text-gray-400 hover:text-gray-200"
          }`}
        >
          <TrendingDown className="w-4 h-4" />
          <span>Libro de Gastos ({expensesList.length})</span>
        </button>

        <button
          ref={(el) => { tabButtonRefs.current["reports"] = el; }}
          type="button"
          onClick={() => setActiveTab("reports")}
          className={`py-3 px-3.5 font-bold text-xs flex items-center gap-2 border-b-2 transition-all whitespace-nowrap flex-shrink-0 active:scale-95 ${
            activeTab === "reports"
              ? "border-amber-500 text-amber-400 font-black bg-amber-500/10 rounded-t-xl"
              : "border-transparent text-gray-400 hover:text-gray-200"
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          <span>Histórico & Reportes Contables</span>
        </button>

        <button
          ref={(el) => { tabButtonRefs.current["audit"] = el; }}
          type="button"
          onClick={() => setActiveTab("audit")}
          className={`py-3 px-3.5 font-bold text-xs flex items-center gap-2 border-b-2 transition-all whitespace-nowrap flex-shrink-0 active:scale-95 ${
            activeTab === "audit"
              ? "border-amber-500 text-amber-400 font-black bg-amber-500/10 rounded-t-xl"
              : "border-transparent text-gray-400 hover:text-gray-200"
          }`}
        >
          <ShieldAlert className="w-4 h-4" />
          <span>Auditoría & Seguridad PIN</span>
        </button>
      </div>

      {/* Tab Content Area */}
      <div
        className="flex-1 flex flex-col min-h-0 overflow-y-auto touch-pan-y"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {activeTab === "shift" && (
          <CajaShiftTab
            activeShift={activeShift}
            liveData={liveData}
            recentClosedShifts={recentClosedShifts}
            interShiftSummary={interShiftSummary}
            onOpenShiftModal={openShiftModalWithSuggestedBase}
            onOpenExpenseModal={() => setShowExpenseModal(true)}
            onSelectPrintShift={setPrintShift}
            onRequestReopenShift={handleRequestReopenShift}
          />
        )}

        {activeTab === "expenses" && (
          <CajaExpensesTab
            expensesList={expensesList}
            filteredExpenses={filteredExpenses}
            expensesPeriodTotals={expensesPeriodTotals}
            selectedExpenseCat={selectedExpenseCat}
            setSelectedExpenseCat={setSelectedExpenseCat}
            expensePeriod={expensePeriod}
            setExpensePeriod={setExpensePeriod}
            expenseCustomDate={expenseCustomDate}
            setExpenseCustomDate={setExpenseCustomDate}
            expenseStartDate={expenseStartDate}
            setExpenseStartDate={setExpenseStartDate}
            expenseEndDate={expenseEndDate}
            setExpenseEndDate={setExpenseEndDate}
            isExpensesLoading={expensesQuery.isFetching}
            onRefresh={() => expensesQuery.refetch()}
            onOpenExpenseModal={() => setShowExpenseModal(true)}
            onDeleteExpense={handleDeleteExpense}
          />
        )}

        {activeTab === "reports" && (
          <CajaReportsTab
            reportData={reportData}
            reportPeriod={reportPeriod}
            setReportPeriod={setReportPeriod}
            customDate={customDate}
            setCustomDate={setCustomDate}
            customStartDate={customStartDate}
            setCustomStartDate={setCustomStartDate}
            customEndDate={customEndDate}
            setCustomEndDate={setCustomEndDate}
            isReportLoading={reportsQuery.isFetching}
            canClearHistory={canClearHistory}
            onRefresh={() => reportsQuery.refetch()}
            onOpenClearHistory={() => setShowClearHistoryModal(true)}
          />
        )}

        {activeTab === "audit" && (
          <CajaAuditTab
            auditLogs={auditLogs}
            auditActionFilter={auditActionFilter}
            setAuditActionFilter={setAuditActionFilter}
            isAuditLoading={auditQuery.isFetching}
            onRefresh={() => auditQuery.refetch()}
          />
        )}
      </div>

      {/* Modales */}
      <CajaModals
        activeShift={activeShift}
        liveData={liveData}
        interShiftSummary={interShiftSummary}
        isSubmitting={isSubmitting}
        isExportingTicket={isExportingTicket}
        showOpenModal={showOpenModal}
        setShowOpenModal={setShowOpenModal}
        openInitialCash={openInitialCash}
        setOpenInitialCash={setOpenInitialCash}
        openCajeroName={openCajeroName}
        setOpenCajeroName={setOpenCajeroName}
        openNotes={openNotes}
        setOpenNotes={setOpenNotes}
        handleOpenShift={handleOpenShift}
        showCloseModal={showCloseModal}
        setShowCloseModal={setShowCloseModal}
        countedCash={countedCash}
        setCountedCash={setCountedCash}
        baseLeftForNext={baseLeftForNext}
        setBaseLeftForNext={setBaseLeftForNext}
        closeNotes={closeNotes}
        setCloseNotes={setCloseNotes}
        liveDiff={liveDiff}
        handleCloseShift={handleCloseShift}
        showExpenseModal={showExpenseModal}
        setShowExpenseModal={setShowExpenseModal}
        expCategory={expCategory}
        setExpCategory={setExpCategory}
        expDescription={expDescription}
        setExpDescription={setExpDescription}
        expAmount={expAmount}
        setExpAmount={setExpAmount}
        expPaymentMethod={expPaymentMethod}
        setExpPaymentMethod={setExpPaymentMethod}
        expResponsible={expResponsible}
        setExpResponsible={setExpResponsible}
        expReceipt={expReceipt}
        setExpReceipt={setExpReceipt}
        handleCreateExpense={handleCreateExpense}
        printShift={printShift}
        setPrintShift={setPrintShift}
        getShiftExpenses={getShiftExpenses}
        handleDownloadTicket={handleDownloadTicket}
        handleShareTicket={handleShareTicket}
        handleWhatsAppShare={handleWhatsAppShare}
        handleCopyTicketText={handleCopyTicketText}
        showClearHistoryModal={showClearHistoryModal}
        setShowClearHistoryModal={setShowClearHistoryModal}
        clearStartDate={clearStartDate}
        setClearStartDate={setClearStartDate}
        clearEndDate={clearEndDate}
        setClearEndDate={setClearEndDate}
        clearIncludeExpenses={clearIncludeExpenses}
        setClearIncludeExpenses={setClearIncludeExpenses}
        handleConfirmClearHistory={handleConfirmClearHistory}
      />

      {authModalConfig && (
        <AdminAuthModal
          isOpen={authModalConfig.isOpen}
          onClose={() => setAuthModalConfig(null)}
          onSuccess={() => {
            setAuthModalConfig(null);
            queryClient.invalidateQueries({ queryKey: ["caja-shift"] });
            queryClient.invalidateQueries({ queryKey: ["caja-expenses"] });
            queryClient.invalidateQueries({ queryKey: ["caja-reports"] });
            queryClient.invalidateQueries({ queryKey: ["caja-audit"] });
          }}
          title={authModalConfig.title}
          description={authModalConfig.description}
          actionType={authModalConfig.actionType}
          payload={authModalConfig.payload}
          confirmButtonText={authModalConfig.confirmButtonText}
          confirmButtonColor={authModalConfig.confirmButtonColor}
          detailsBadge={authModalConfig.detailsBadge}
        />
      )}
    </div>
  );
}
