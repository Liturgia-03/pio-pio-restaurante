"use client";

import React, { useState, useEffect, useCallback, useMemo, useSyncExternalStore } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Utensils, Plus, History, Users } from "lucide-react";
import { toast } from "sonner";
import { formatPrice } from "@/lib/formatters";
import type { TableCardData, TableSessionData, WaiterItem } from "@/types";
import { AdminAuthModal } from "@/components/admin/AdminAuthModal";
import { useBodyScrollLock } from "@/lib/use-body-scroll-lock";
import { TablesGridTab } from "@/components/admin/tables/TablesGridTab";
import { TablesHistoryTab } from "@/components/admin/tables/TablesHistoryTab";
import { TablesWaitersTab } from "@/components/admin/tables/TablesWaitersTab";
import { TableDetailModal } from "@/components/admin/tables/TableDetailModal";
import { TablesModals } from "@/components/admin/tables/TablesModals";
import type {
  MenuCategory,
  MenuItem,
  StagedOrderItem,
  TableFilter,
  TablesAuthModalConfig,
} from "@/components/admin/tables/constants";

interface TablesApiPayload {
  tables: TableCardData[];
  counts?: {
    open: number;
    pending: number;
    billRequested: number;
    free: number;
    pendingDelivery: number;
  };
  todaySessions?: TableSessionData[];
  closedSessionsToday?: TableSessionData[];
}

const emptySubscribe = () => () => { };

export default function AdminTablesCashierPage() {
  const queryClient = useQueryClient();
  const isMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [activeTab, setActiveTab] = useState<"tables" | "history" | "waiters">("tables");
  const [isActionLoading, setIsActionLoading] = useState(false);

  const [selectedTable, setSelectedTable] = useState<TableCardData | null>(null);

  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [searchProductQuery, setSearchProductQuery] = useState("");
  const [selectedCategoryTab, setSelectedCategoryTab] = useState("all");
  const [stagedItems, setStagedItems] = useState<StagedOrderItem[]>([]);

  const [itemToCancel, setItemToCancel] = useState<{ id: string; name: string } | null>(null);
  const [cancelReason, setCancelReason] = useState("");

  const [showNewWaiterModal, setShowNewWaiterModal] = useState(false);
  const [newWaiterName, setNewWaiterName] = useState("");
  const [newWaiterPin, setNewWaiterPin] = useState("");

  const [editingWaiter, setEditingWaiter] = useState<WaiterItem | null>(null);
  const [editWaiterName, setEditWaiterName] = useState("");
  const [editWaiterPin, setEditWaiterPin] = useState("");

  const [showNewTableModal, setShowNewTableModal] = useState(false);
  const [newTableNumber, setNewTableNumber] = useState("");
  const [newTableLabel, setNewTableLabel] = useState("");

  const [editingTable, setEditingTable] = useState<TableCardData | null>(null);
  const [editTableNumber, setEditTableNumber] = useState("");
  const [editTableLabel, setEditTableLabel] = useState("");

  const [showTransferModal, setShowTransferModal] = useState(false);
  const [targetTableNumber, setTargetTableNumber] = useState("");

  const [checkoutPaymentMethod, setCheckoutPaymentMethod] = useState<
    "CASH" | "NEQUI" | "CARD" | "MIXED"
  >("CASH");
  const [tableSelectedBills, setTableSelectedBills] = useState<number[]>([]);
  const [tableMixedCash, setTableMixedCash] = useState(0);
  const [tableMixedTransfer, setTableMixedTransfer] = useState(0);

  const [showAssignWaiterModal, setShowAssignWaiterModal] = useState(false);
  const [tableFilter, setTableFilter] = useState<TableFilter>("all");
  const [authModalConfig, setAuthModalConfig] = useState<TablesAuthModalConfig | null>(null);

  const [editingPaymentSession, setEditingPaymentSession] = useState<TableSessionData | null>(null);
  const [selectedNewPaymentMethod, setSelectedNewPaymentMethod] = useState<
    "CASH" | "NEQUI" | "CARD" | "MIXED"
  >("CASH");
  const [mixedCashAmount, setMixedCashAmount] = useState(0);
  const [mixedTransferAmount, setMixedTransferAmount] = useState(0);
  const [activeActionsMenuSessionId, setActiveActionsMenuSessionId] = useState<string | null>(null);

  // React Query: Mesas en vivo (refresco cada 6s en primer plano)
  const tablesQuery = useQuery<TablesApiPayload>({
    queryKey: ["admin-tables"],
    queryFn: async () => {
      const res = await fetch("/api/tables");
      const json = await res.json();
      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.message || "Error al cargar mesas");
      }
      return json.data as TablesApiPayload;
    },
    refetchInterval: 6000,
    refetchIntervalInBackground: false,
  });

  const waitersQuery = useQuery<WaiterItem[]>({
    queryKey: ["admin-waiters"],
    queryFn: async () => {
      const res = await fetch("/api/admin/waiters");
      const json = await res.json();
      return (json.data || []) as WaiterItem[];
    },
  });

  const menuQuery = useQuery<MenuCategory[]>({
    queryKey: ["admin-tables-menu"],
    queryFn: async () => {
      const res = await fetch("/api/public/menu");
      const json = await res.json();
      return (json.data?.categories || []) as MenuCategory[];
    },
    staleTime: 60000,
  });

  // Escucha de eventos personalizados de Barra Rápida para refrescar mesas inmediatamente
  useEffect(() => {
    const handleCustomBarraRefresh = () => {
      queryClient.invalidateQueries({ queryKey: ["admin-tables"] });
    };
    window.addEventListener("refresh-tables", handleCustomBarraRefresh);
    return () => {
      window.removeEventListener("refresh-tables", handleCustomBarraRefresh);
    };
  }, [queryClient]);

  const tablesData = useMemo(() => tablesQuery.data?.tables ?? [], [tablesQuery.data]);
  const counts = useMemo(
    () =>
      tablesQuery.data?.counts ?? {
        open: 0,
        pending: 0,
        billRequested: 0,
        free: 0,
        pendingDelivery: 0,
      },
    [tablesQuery.data]
  );
  const todaySessions = useMemo(
    () => tablesQuery.data?.todaySessions ?? tablesQuery.data?.closedSessionsToday ?? [],
    [tablesQuery.data]
  );
  const waiters = useMemo(() => waitersQuery.data ?? [], [waitersQuery.data]);
  const categories = useMemo(() => menuQuery.data ?? [], [menuQuery.data]);

  // Mantener la mesa seleccionada sincronizada con los últimos datos del servidor sin setState en useEffect
  const resolvedSelectedTable = useMemo(() => {
    if (!selectedTable) return null;
    return tablesData.find((t) => t.tableNumber === selectedTable.tableNumber) ?? selectedTable;
  }, [selectedTable, tablesData]);

  const handleSelectTable = useCallback((table: TableCardData | null) => {
    setSelectedTable(table);
    if (table?.session) {
      const tot = Number(table.session.total || 0);
      setCheckoutPaymentMethod("CASH");
      setTableSelectedBills([]);
      const half = Math.floor(tot / 2000) * 1000;
      setTableMixedCash(half);
      setTableMixedTransfer(Math.max(0, tot - half));
    }
  }, []);

  const refreshTables = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ["admin-tables"] });
  }, [queryClient]);

  const refreshWaiters = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ["admin-waiters"] });
  }, [queryClient]);

  const isAnyTableModalOpen = Boolean(
    resolvedSelectedTable ||
    showAddProductModal ||
    showAssignWaiterModal ||
    showNewWaiterModal ||
    editingWaiter ||
    showNewTableModal ||
    editingTable ||
    editingPaymentSession ||
    authModalConfig
  );
  useBodyScrollLock(isAnyTableModalOpen);

  const filteredTables = useMemo(() => {
    if (tableFilter === "free") return tablesData.filter((t) => t.status === "FREE");
    if (tableFilter === "pending") return tablesData.filter((t) => t.status === "PENDING_CONFIRMATION");
    if (tableFilter === "open") return tablesData.filter((t) => t.status === "OPEN");
    if (tableFilter === "billRequested") return tablesData.filter((t) => t.status === "BILL_REQUESTED");
    if (tableFilter === "pendingDelivery") return tablesData.filter((t) => t.hasPendingDelivery);
    return tablesData;
  }, [tablesData, tableFilter]);

  const totalInTables = useMemo(
    () =>
      tablesData.reduce(
        (acc, t) => (t.session && t.status !== "CLOSED" ? acc + t.session.total : acc),
        0
      ),
    [tablesData]
  );

  const totalCollectedToday = useMemo(
    () =>
      todaySessions
        .filter((s) => s.status === "CLOSED")
        .reduce((acc, s) => acc + s.total, 0),
    [todaySessions]
  );

  const tableTotalCashReceived = useMemo(
    () => tableSelectedBills.reduce((acc, b) => acc + b, 0),
    [tableSelectedBills]
  );

  const tableCashChange = useMemo(() => {
    if (!resolvedSelectedTable?.session) return 0;
    const tot = Number(resolvedSelectedTable.session.total || 0);
    const amountToCover = checkoutPaymentMethod === "MIXED" ? tableMixedCash : tot;
    return Math.max(0, tableTotalCashReceived - amountToCover);
  }, [checkoutPaymentMethod, tableMixedCash, tableTotalCashReceived, resolvedSelectedTable]);

  const handleAddTableBill = (amount: number) => {
    setTableSelectedBills((prev) => [...prev, amount]);
  };

  const handleRemoveTableBillAt = (index: number) => {
    setTableSelectedBills((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSetExactTableCash = () => {
    if (!resolvedSelectedTable?.session) return;
    const tot = Number(resolvedSelectedTable.session.total || 0);
    const target = checkoutPaymentMethod === "MIXED" ? tableMixedCash : tot;
    setTableSelectedBills([target]);
  };

  const handleResetTableBills = () => {
    setTableSelectedBills([]);
  };

  const handleRequestReactivateSession = (session: TableSessionData) => {
    setAuthModalConfig({
      isOpen: true,
      title: "Reactivar Cuenta Cobrada",
      description: `La cuenta de ${session.tableNumber} volverá al estado ABIERTA en el panel de mesas y se reactivará su atención.`,
      actionType: "REACTIVATE_SESSION",
      payload: { sessionId: session.id },
      confirmButtonText: "Autorizar y Reactivar",
      confirmButtonColor: "amber",
      detailsBadge: `${session.tableNumber} • Total: ${formatPrice(session.total)}`,
    });
  };

  const handleRequestCancelSession = (session: TableSessionData) => {
    setAuthModalConfig({
      isOpen: true,
      title: "Anulación Formal de Venta",
      description: `La cuenta de ${session.tableNumber} quedará como ANULADA y no sumará a los reportes de ventas ni arqueos de caja.`,
      actionType: "CANCEL_SESSION",
      payload: { sessionId: session.id },
      confirmButtonText: "Autorizar y Anular",
      confirmButtonColor: "rose",
      detailsBadge: `${session.tableNumber} • Total: ${formatPrice(session.total)}`,
    });
  };

  const handleRequestDeleteSession = (session: TableSessionData) => {
    setAuthModalConfig({
      isOpen: true,
      title: "Eliminación Definitiva de Cuenta",
      description:
        "Esta cuenta y sus productos asociados serán eliminados permanentemente del sistema (queda respaldo en auditoría).",
      actionType: "DELETE_SESSION",
      payload: { sessionId: session.id },
      confirmButtonText: "Eliminar Permanentemente",
      confirmButtonColor: "rose",
      detailsBadge: `PELIGRO: Eliminar ${session.tableNumber} (${formatPrice(session.total)})`,
    });
  };

  const handleOpenEditPaymentModal = (session: TableSessionData) => {
    setEditingPaymentSession(session);
    setSelectedNewPaymentMethod("CASH");
    setMixedCashAmount(Math.round(session.total / 2));
    setMixedTransferAmount(session.total - Math.round(session.total / 2));
  };

  const handleConfirmEditPaymentSelection = () => {
    if (!editingPaymentSession) return;
    const session = editingPaymentSession;
    setEditingPaymentSession(null);

    setAuthModalConfig({
      isOpen: true,
      title: "Cambiar Forma de Pago",
      description: `Actualizar la forma de pago de ${session.tableNumber} a ${selectedNewPaymentMethod}. El arqueo de caja se recalibrará de inmediato.`,
      actionType: "EDIT_PAYMENT_METHOD",
      payload: {
        sessionId: session.id,
        newPaymentMethod: selectedNewPaymentMethod,
        mixedCash: selectedNewPaymentMethod === "MIXED" ? mixedCashAmount : undefined,
        mixedTransfer: selectedNewPaymentMethod === "MIXED" ? mixedTransferAmount : undefined,
      },
      confirmButtonText: "Autorizar y Cambiar",
      confirmButtonColor: "blue",
      detailsBadge: `${session.tableNumber} • Total: ${formatPrice(session.total)} • A: ${selectedNewPaymentMethod}`,
    });
  };

  const handleCheckoutAndFreeTable = async (sessionId: string, tableNumber: string) => {
    if (!resolvedSelectedTable?.session) return;
    const tot = Number(resolvedSelectedTable.session.total || 0);

    if (checkoutPaymentMethod === "CASH" && tableTotalCashReceived > 0 && tableTotalCashReceived < tot) {
      toast.error(
        `El efectivo entregado (${formatPrice(tableTotalCashReceived)}) es menor a la cuenta (${formatPrice(tot)}). Usa los billetes o presiona "Exacto".`
      );
      return;
    }
    if (
      checkoutPaymentMethod === "MIXED" &&
      tableMixedCash > 0 &&
      tableTotalCashReceived > 0 &&
      tableTotalCashReceived < tableMixedCash
    ) {
      toast.error(
        `El efectivo entregado (${formatPrice(tableTotalCashReceived)}) es menor a la parte en efectivo pactada (${formatPrice(tableMixedCash)}). Usa los billetes o presiona "Exacto".`
      );
      return;
    }

    if (!confirm(`¿Confirmas el cobro y liberación inmediata de la Mesa #${tableNumber}?`)) {
      return;
    }

    setIsActionLoading(true);
    try {
      const res = await fetch(`/api/tables/${sessionId}/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          closedBy: "Admin en Caja",
          paymentMethod: checkoutPaymentMethod,
          cashPaidAmount:
            checkoutPaymentMethod === "CASH" || checkoutPaymentMethod === "MIXED"
              ? tableTotalCashReceived || (checkoutPaymentMethod === "MIXED" ? tableMixedCash : tot)
              : undefined,
          cashChange:
            checkoutPaymentMethod === "CASH" || checkoutPaymentMethod === "MIXED"
              ? tableCashChange
              : undefined,
          mixedCash: checkoutPaymentMethod === "MIXED" ? tableMixedCash : undefined,
          mixedTransfer: checkoutPaymentMethod === "MIXED" ? tableMixedTransfer : undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message);

      toast.success(json.message || `¡Mesa #${tableNumber} cobrada exitosamente y liberada!`);
      setSelectedTable(null);
      await refreshTables();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Error al procesar cobro");
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleConfirmOrder = async (sessionId: string, action: "CONFIRM" | "REJECT") => {
    setIsActionLoading(true);
    try {
      const res = await fetch(`/api/tables/${sessionId}/confirm`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, waiterName: "Caja Central" }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message);

      toast.success(action === "CONFIRM" ? "Pedido QR confirmado y marchado" : "Pedido QR rechazado");
      await refreshTables();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Error al procesar pedido");
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleCancelItem = async () => {
    if (!itemToCancel) return;
    if (!cancelReason.trim()) {
      toast.error("Por favor ingresa el motivo de la anulación");
      return;
    }

    setIsActionLoading(true);
    try {
      const res = await fetch(`/api/tables/items/${itemToCancel.id}/cancel`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: cancelReason.trim() }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message);

      toast.success("Ítem anulado y total de la cuenta actualizado");
      setItemToCancel(null);
      setCancelReason("");
      await refreshTables();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Error al anular ítem");
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleMarkDelivered = async (sessionId: string) => {
    setIsActionLoading(true);
    try {
      const res = await fetch(`/api/tables/${sessionId}/deliver`, { method: "POST" });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message);

      toast.success(json.message || "Pedido entregado en mesa exitosamente");
      await refreshTables();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Error al marcar entrega");
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleSaveCashierOrder = async () => {
    if (!resolvedSelectedTable || stagedItems.length === 0) return;
    setIsActionLoading(true);
    try {
      const res = await fetch("/api/tables/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tableNumber: resolvedSelectedTable.tableNumber,
          addedBy: "ADMIN_CASHIER",
          waiterName: "Caja Central",
          items: stagedItems,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message);

      toast.success("Productos agregados exitosamente a la cuenta");
      setStagedItems([]);
      setShowAddProductModal(false);
      await refreshTables();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Error al agregar productos");
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleTransferTable = async () => {
    if (!resolvedSelectedTable?.session || !targetTableNumber) return;
    setIsActionLoading(true);
    try {
      const res = await fetch(`/api/tables/${resolvedSelectedTable.session.id}/transfer`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newTableNumber: targetTableNumber }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message);

      toast.success(`Cuenta transferida exitosamente a Mesa #${targetTableNumber}`);
      setShowTransferModal(false);
      setTargetTableNumber("");
      setSelectedTable(null);
      await refreshTables();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Error al transferir mesa");
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleAssignWaiter = async (sessionId: string, waiterId: string | null) => {
    setIsActionLoading(true);
    try {
      const res = await fetch(`/api/tables/${sessionId}/assign-waiter`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ waiterId }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message);

      toast.success(json.message || "Mesero asignado exitosamente a la mesa");
      setShowAssignWaiterModal(false);
      await refreshTables();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Error al asignar mesero a la mesa");
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleCreateWaiter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWaiterName.trim() || newWaiterPin.length !== 4) {
      toast.error("El nombre es requerido y el PIN debe ser exactamente de 4 dígitos");
      return;
    }
    setIsActionLoading(true);
    try {
      const res = await fetch("/api/admin/waiters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newWaiterName.trim(), pin: newWaiterPin.trim() }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message);

      toast.success(`Mesero ${newWaiterName} registrado exitosamente`);
      setNewWaiterName("");
      setNewWaiterPin("");
      setShowNewWaiterModal(false);
      await refreshWaiters();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Error al crear mesero");
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleToggleWaiterStatus = async (waiterId: string, currentActive: boolean) => {
    try {
      const res = await fetch(`/api/admin/waiters/${waiterId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !currentActive }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message);

      toast.success(currentActive ? "Mesero desactivado" : "Mesero activado");
      await refreshWaiters();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Error al actualizar mesero");
    }
  };

  const handleUpdateWaiter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingWaiter || !editWaiterName.trim()) {
      toast.error("El nombre del mesero es requerido");
      return;
    }
    if (editWaiterPin && editWaiterPin.length !== 4) {
      toast.error("Si ingresas un nuevo PIN, debe tener exactamente 4 dígitos");
      return;
    }
    setIsActionLoading(true);
    try {
      const res = await fetch(`/api/admin/waiters/${editingWaiter.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editWaiterName.trim(),
          ...(editWaiterPin.trim().length === 4 ? { pin: editWaiterPin.trim() } : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message);

      toast.success("Mesero actualizado correctamente");
      setEditingWaiter(null);
      await refreshWaiters();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Error al actualizar mesero");
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleDeleteWaiter = async (waiter: WaiterItem) => {
    if (!confirm(`¿Eliminar permanentemente al mesero "${waiter.name}"?`)) return;
    setIsActionLoading(true);
    try {
      const res = await fetch(`/api/admin/waiters/${waiter.id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message);

      toast.success(json.message || "Mesero eliminado correctamente");
      await refreshWaiters();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Error al eliminar mesero");
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleCreateTable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTableNumber.trim()) {
      toast.error("El número o identificador de mesa es requerido");
      return;
    }
    setIsActionLoading(true);
    try {
      const res = await fetch("/api/admin/tables", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          number: newTableNumber.trim(),
          label: newTableLabel.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message);

      toast.success(json.message || "Mesa creada exitosamente");
      setNewTableNumber("");
      setNewTableLabel("");
      setShowNewTableModal(false);
      await refreshTables();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Error al crear mesa");
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleUpdateTable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTable || !editingTable.id || !editTableNumber.trim()) {
      toast.error("El número de mesa es requerido");
      return;
    }
    setIsActionLoading(true);
    try {
      const res = await fetch(`/api/admin/tables/${editingTable.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          number: editTableNumber.trim(),
          label: editTableLabel.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message);

      toast.success(json.message || "Mesa actualizada exitosamente");
      setEditingTable(null);
      setSelectedTable(null);
      await refreshTables();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Error al actualizar mesa");
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleDeleteTable = async (table: TableCardData) => {
    if (!table.id) {
      toast.error("Identificador de mesa no válido");
      return;
    }
    if (table.status !== "FREE") {
      toast.error("No puedes eliminar una mesa ocupada. Debes liberarla o cobrarla primero.");
      return;
    }
    if (!confirm(`¿Eliminar permanentemente la Mesa #${table.tableNumber}?`)) return;

    setIsActionLoading(true);
    try {
      const res = await fetch(`/api/admin/tables/${table.id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message);

      toast.success(json.message || "Mesa eliminada correctamente");
      setSelectedTable(null);
      await refreshTables();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Error al eliminar mesa");
    } finally {
      setIsActionLoading(false);
    }
  };

  const filteredDishes = useMemo(() => {
    let list: { dish: MenuItem; categoryName: string }[] = [];
    categories.forEach((cat) => {
      if (selectedCategoryTab === "all" || selectedCategoryTab === cat.id) {
        cat.dishes.forEach((d) => {
          if (d.isAvailable) {
            list.push({ dish: d, categoryName: cat.name });
          }
        });
      }
    });

    if (searchProductQuery.trim()) {
      const q = searchProductQuery.toLowerCase();
      list = list.filter(
        (it) =>
          it.dish.name.toLowerCase().includes(q) ||
          it.categoryName.toLowerCase().includes(q)
      );
    }
    return list;
  }, [categories, selectedCategoryTab, searchProductQuery]);

  if (!isMounted) {
    return null;
  }

  return (
    <div suppressHydrationWarning className="space-y-6">
      {/* Encabezado y Pestañas */}
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 bg-[#14161a] p-4 sm:p-5 rounded-3xl border border-gray-800">
        <div className="flex items-center gap-2.5">
          <span className="p-2.5 bg-amber-500/20 text-amber-400 rounded-xl text-lg font-black shrink-0">
            🍽️
          </span>
          <div>
            <h1 className="text-xl font-black text-white uppercase tracking-wider">
              Control de Mesas y Caja
            </h1>
            <p className="text-xs text-gray-400">
              Pío Pío • Sincronización en tiempo real entre Salón, QR y Caja
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 bg-[#0f1115] p-1.5 rounded-2xl border border-gray-800 overflow-x-auto md:overflow-x-visible max-w-full md:max-w-none shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab("tables")}
            className={`px-2.5 sm:px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${activeTab === "tables"
              ? "bg-amber-500 text-black shadow-md font-black"
              : "text-gray-400 hover:text-white"
              }`}
          >
            <Utensils className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden md:inline">Mesas Activas</span>
            <span className="md:hidden">Mesas</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("history")}
            className={`px-2.5 sm:px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${activeTab === "history"
              ? "bg-amber-500 text-black shadow-md font-black"
              : "text-gray-400 hover:text-white"
              }`}
          >
            <History className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden lg:inline">Cuentas Cerradas Hoy</span>
            <span className="lg:hidden">Cuentas Hoy</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("waiters")}
            className={`px-2.5 sm:px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${activeTab === "waiters"
              ? "bg-amber-500 text-black shadow-md font-black"
              : "text-gray-400 hover:text-white"
              }`}
          >
            <Users className="w-3.5 h-3.5 shrink-0" />
            <span>Meseros ({waiters.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setShowNewTableModal(true)}
            className="px-2.5 sm:px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-xs rounded-xl shadow-md flex items-center gap-1.5 transition-all active:scale-95 whitespace-nowrap shrink-0"
            title="Crear nueva mesa"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span>Nueva Mesa</span>
          </button>
        </div>
      </div>

      {activeTab === "tables" && (
        <TablesGridTab
          tablesData={tablesData}
          filteredTables={filteredTables}
          counts={counts}
          selectedTable={resolvedSelectedTable}
          tableFilter={tableFilter}
          setTableFilter={setTableFilter}
          totalInTables={totalInTables}
          onSelectTable={handleSelectTable}
        />
      )}

      {activeTab === "history" && (
        <TablesHistoryTab
          todaySessions={todaySessions}
          totalCollectedToday={totalCollectedToday}
          activeActionsMenuSessionId={activeActionsMenuSessionId}
          setActiveActionsMenuSessionId={setActiveActionsMenuSessionId}
          onRequestReactivateSession={handleRequestReactivateSession}
          onRequestCancelSession={handleRequestCancelSession}
          onRequestDeleteSession={handleRequestDeleteSession}
          onOpenEditPaymentModal={handleOpenEditPaymentModal}
        />
      )}

      {activeTab === "waiters" && (
        <TablesWaitersTab
          waiters={waiters}
          onOpenNewWaiter={() => setShowNewWaiterModal(true)}
          onEditWaiter={(w) => {
            setEditingWaiter(w);
            setEditWaiterName(w.name);
            setEditWaiterPin("");
          }}
          onToggleWaiterStatus={handleToggleWaiterStatus}
          onDeleteWaiter={handleDeleteWaiter}
        />
      )}

      <TableDetailModal
        selectedTable={resolvedSelectedTable}
        showAddProductModal={showAddProductModal}
        itemToCancel={itemToCancel}
        showTransferModal={showTransferModal}
        isActionLoading={isActionLoading}
        checkoutPaymentMethod={checkoutPaymentMethod}
        setCheckoutPaymentMethod={setCheckoutPaymentMethod}
        tableSelectedBills={tableSelectedBills}
        tableMixedCash={tableMixedCash}
        setTableMixedCash={setTableMixedCash}
        tableMixedTransfer={tableMixedTransfer}
        setTableMixedTransfer={setTableMixedTransfer}
        tableTotalCashReceived={tableTotalCashReceived}
        tableCashChange={tableCashChange}
        handleAddTableBill={handleAddTableBill}
        handleRemoveTableBillAt={handleRemoveTableBillAt}
        handleSetExactTableCash={handleSetExactTableCash}
        handleResetTableBills={handleResetTableBills}
        onClose={() => handleSelectTable(null)}
        onOpenAddProduct={() => {
          setStagedItems([]);
          setShowAddProductModal(true);
        }}
        onOpenTransfer={() => setShowTransferModal(true)}
        onOpenAssignWaiter={() => setShowAssignWaiterModal(true)}
        onEditTable={(t) => {
          setEditingTable(t);
          setEditTableNumber(t.tableNumber);
          setEditTableLabel(t.label || "");
        }}
        onDeleteTable={handleDeleteTable}
        onConfirmOrder={handleConfirmOrder}
        onCancelItemSelect={(item) => setItemToCancel(item)}
        onMarkDelivered={handleMarkDelivered}
        onCheckoutAndFree={handleCheckoutAndFreeTable}
      />

      <TablesModals
        tablesData={tablesData}
        waiters={waiters}
        categories={categories}
        filteredDishes={filteredDishes}
        isActionLoading={isActionLoading}
        selectedTable={resolvedSelectedTable}
        showTransferModal={showTransferModal}
        setShowTransferModal={setShowTransferModal}
        targetTableNumber={targetTableNumber}
        setTargetTableNumber={setTargetTableNumber}
        handleTransferTable={handleTransferTable}
        showAddProductModal={showAddProductModal}
        setShowAddProductModal={setShowAddProductModal}
        searchProductQuery={searchProductQuery}
        setSearchProductQuery={setSearchProductQuery}
        selectedCategoryTab={selectedCategoryTab}
        setSelectedCategoryTab={setSelectedCategoryTab}
        stagedItems={stagedItems}
        setStagedItems={setStagedItems}
        handleSaveCashierOrder={handleSaveCashierOrder}
        itemToCancel={itemToCancel}
        setItemToCancel={setItemToCancel}
        cancelReason={cancelReason}
        setCancelReason={setCancelReason}
        handleCancelItem={handleCancelItem}
        showNewWaiterModal={showNewWaiterModal}
        setShowNewWaiterModal={setShowNewWaiterModal}
        newWaiterName={newWaiterName}
        setNewWaiterName={setNewWaiterName}
        newWaiterPin={newWaiterPin}
        setNewWaiterPin={setNewWaiterPin}
        handleCreateWaiter={handleCreateWaiter}
        showAssignWaiterModal={showAssignWaiterModal}
        setShowAssignWaiterModal={setShowAssignWaiterModal}
        handleAssignWaiter={handleAssignWaiter}
        editingWaiter={editingWaiter}
        setEditingWaiter={setEditingWaiter}
        editWaiterName={editWaiterName}
        setEditWaiterName={setEditWaiterName}
        editWaiterPin={editWaiterPin}
        setEditWaiterPin={setEditWaiterPin}
        handleUpdateWaiter={handleUpdateWaiter}
        showNewTableModal={showNewTableModal}
        setShowNewTableModal={setShowNewTableModal}
        newTableNumber={newTableNumber}
        setNewTableNumber={setNewTableNumber}
        newTableLabel={newTableLabel}
        setNewTableLabel={setNewTableLabel}
        handleCreateTable={handleCreateTable}
        editingTable={editingTable}
        setEditingTable={setEditingTable}
        editTableNumber={editTableNumber}
        setEditTableNumber={setEditTableNumber}
        editTableLabel={editTableLabel}
        setEditTableLabel={setEditTableLabel}
        handleUpdateTable={handleUpdateTable}
        editingPaymentSession={editingPaymentSession}
        setEditingPaymentSession={setEditingPaymentSession}
        selectedNewPaymentMethod={selectedNewPaymentMethod}
        setSelectedNewPaymentMethod={setSelectedNewPaymentMethod}
        mixedCashAmount={mixedCashAmount}
        setMixedCashAmount={setMixedCashAmount}
        mixedTransferAmount={mixedTransferAmount}
        setMixedTransferAmount={setMixedTransferAmount}
        handleConfirmEditPaymentSelection={handleConfirmEditPaymentSelection}
      />

      {authModalConfig && (
        <AdminAuthModal
          isOpen={authModalConfig.isOpen}
          onClose={() => setAuthModalConfig(null)}
          onSuccess={() => {
            setAuthModalConfig(null);
            refreshTables();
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
