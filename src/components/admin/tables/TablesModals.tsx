"use client";

import {
  Plus,
  Search,
  Trash2,
  X,
  ShieldAlert,
  Users,
  UserCheck,
  CheckCircle2,
  Edit2,
  CreditCard,
  DollarSign,
  Wallet,
  RotateCcw,
  ArrowRightLeft,
} from "lucide-react";
import { toast } from "sonner";
import { SmartImage } from "@/components/common/SmartImage";
import { formatPrice } from "@/lib/formatters";
import type { TableCardData, TableSessionData, WaiterItem } from "@/types";
import type { MenuCategory, MenuItem, StagedOrderItem } from "./constants";

interface TablesModalsProps {
  tablesData: TableCardData[];
  waiters: WaiterItem[];
  categories: MenuCategory[];
  filteredDishes: { dish: MenuItem; categoryName: string }[];
  isActionLoading: boolean;
  selectedTable: TableCardData | null;

  showTransferModal: boolean;
  setShowTransferModal: (v: boolean) => void;
  targetTableNumber: string;
  setTargetTableNumber: (v: string) => void;
  handleTransferTable: () => void;

  showAddProductModal: boolean;
  setShowAddProductModal: (v: boolean) => void;
  searchProductQuery: string;
  setSearchProductQuery: (v: string) => void;
  selectedCategoryTab: string;
  setSelectedCategoryTab: (v: string) => void;
  stagedItems: StagedOrderItem[];
  setStagedItems: React.Dispatch<React.SetStateAction<StagedOrderItem[]>>;
  handleSaveCashierOrder: () => void;

  itemToCancel: { id: string; name: string } | null;
  setItemToCancel: (v: { id: string; name: string } | null) => void;
  cancelReason: string;
  setCancelReason: (v: string) => void;
  handleCancelItem: () => void;

  showNewWaiterModal: boolean;
  setShowNewWaiterModal: (v: boolean) => void;
  newWaiterName: string;
  setNewWaiterName: (v: string) => void;
  newWaiterPin: string;
  setNewWaiterPin: (v: string) => void;
  handleCreateWaiter: (e: React.FormEvent) => void;

  showAssignWaiterModal: boolean;
  setShowAssignWaiterModal: (v: boolean) => void;
  handleAssignWaiter: (sessionId: string, waiterId: string | null) => void;

  editingWaiter: WaiterItem | null;
  setEditingWaiter: (w: WaiterItem | null) => void;
  editWaiterName: string;
  setEditWaiterName: (v: string) => void;
  editWaiterPin: string;
  setEditWaiterPin: (v: string) => void;
  handleUpdateWaiter: (e: React.FormEvent) => void;

  showNewTableModal: boolean;
  setShowNewTableModal: (v: boolean) => void;
  newTableNumber: string;
  setNewTableNumber: (v: string) => void;
  newTableLabel: string;
  setNewTableLabel: (v: string) => void;
  handleCreateTable: (e: React.FormEvent) => void;

  editingTable: TableCardData | null;
  setEditingTable: (t: TableCardData | null) => void;
  editTableNumber: string;
  setEditTableNumber: (v: string) => void;
  editTableLabel: string;
  setEditTableLabel: (v: string) => void;
  handleUpdateTable: (e: React.FormEvent) => void;

  editingPaymentSession: TableSessionData | null;
  setEditingPaymentSession: (s: TableSessionData | null) => void;
  selectedNewPaymentMethod: "CASH" | "NEQUI" | "CARD" | "MIXED";
  setSelectedNewPaymentMethod: (m: "CASH" | "NEQUI" | "CARD" | "MIXED") => void;
  mixedCashAmount: number;
  setMixedCashAmount: (v: number) => void;
  mixedTransferAmount: number;
  setMixedTransferAmount: (v: number) => void;
  handleConfirmEditPaymentSelection: () => void;
}

export function TablesModals({
  tablesData,
  waiters,
  categories,
  filteredDishes,
  isActionLoading,
  selectedTable,
  showTransferModal,
  setShowTransferModal,
  targetTableNumber,
  setTargetTableNumber,
  handleTransferTable,
  showAddProductModal,
  setShowAddProductModal,
  searchProductQuery,
  setSearchProductQuery,
  selectedCategoryTab,
  setSelectedCategoryTab,
  stagedItems,
  setStagedItems,
  handleSaveCashierOrder,
  itemToCancel,
  setItemToCancel,
  cancelReason,
  setCancelReason,
  handleCancelItem,
  showNewWaiterModal,
  setShowNewWaiterModal,
  newWaiterName,
  setNewWaiterName,
  newWaiterPin,
  setNewWaiterPin,
  handleCreateWaiter,
  showAssignWaiterModal,
  setShowAssignWaiterModal,
  handleAssignWaiter,
  editingWaiter,
  setEditingWaiter,
  editWaiterName,
  setEditWaiterName,
  editWaiterPin,
  setEditWaiterPin,
  handleUpdateWaiter,
  showNewTableModal,
  setShowNewTableModal,
  newTableNumber,
  setNewTableNumber,
  newTableLabel,
  setNewTableLabel,
  handleCreateTable,
  editingTable,
  setEditingTable,
  editTableNumber,
  setEditTableNumber,
  editTableLabel,
  setEditTableLabel,
  handleUpdateTable,
  editingPaymentSession,
  setEditingPaymentSession,
  selectedNewPaymentMethod,
  setSelectedNewPaymentMethod,
  mixedCashAmount,
  setMixedCashAmount,
  mixedTransferAmount,
  setMixedTransferAmount,
  handleConfirmEditPaymentSelection,
}: TablesModalsProps) {
  return (
    <>
      {showTransferModal && selectedTable?.session && (
        <div
          className="fixed inset-0 z-55 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 overflow-y-auto overscroll-contain animate-in fade-in"
          onClick={() => setShowTransferModal(false)}
        >
          <div
            className="w-full max-w-sm max-h-[90dvh] overflow-y-auto overscroll-contain my-auto bg-[#14161a] border border-gray-800 rounded-3xl p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <ArrowRightLeft className="w-4 h-4 text-blue-400" />
                <span>Cambiar Mesa #{selectedTable.tableNumber}</span>
              </h3>
              <button
                onClick={() => setShowTransferModal(false)}
                className="w-7 h-7 rounded-full bg-gray-800 text-gray-400 hover:text-white flex items-center justify-center"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <p className="text-xs text-gray-400">
              Selecciona una mesa libre a la cual trasladar la cuenta actual:
            </p>

            <div className="grid grid-cols-4 gap-2 max-h-48 overflow-y-auto p-1">
              {tablesData
                .filter((t) => t.status === "FREE")
                .map((freeTable) => (
                  <button
                    key={freeTable.tableNumber}
                    type="button"
                    onClick={() => setTargetTableNumber(freeTable.tableNumber)}
                    className={`p-2.5 rounded-xl border text-xs font-black transition-all ${
                      targetTableNumber === freeTable.tableNumber
                        ? "bg-blue-600 border-blue-400 text-white ring-2 ring-blue-500/50"
                        : "bg-[#181b20] border-gray-800 text-gray-300 hover:border-gray-700"
                    }`}
                  >
                    #{freeTable.tableNumber}
                  </button>
                ))}
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowTransferModal(false)}
                className="flex-1 py-2.5 bg-gray-800 hover:bg-gray-700 text-gray-300 font-bold text-xs rounded-xl"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleTransferTable}
                disabled={!targetTableNumber || isActionLoading}
                className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-black text-xs rounded-xl shadow-lg shadow-blue-600/30"
              >
                {isActionLoading ? "Transfiriendo..." : "Confirmar Cambio"}
              </button>
            </div>
          </div>
        </div>
      )}

      {showAddProductModal && selectedTable && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/85 backdrop-blur-sm p-0 sm:p-4 overscroll-contain animate-in fade-in"
          onClick={() => setShowAddProductModal(false)}
        >
          <div
            className="w-full max-w-2xl max-h-[90dvh] overflow-hidden overscroll-contain bg-[#14161a] border border-gray-800 rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 bg-[#14161a] border-b border-gray-800 flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-white">
                  Agregar a Cuenta - Mesa #{selectedTable.tableNumber}
                </h3>
                <span className="text-xs text-gray-400">
                  Adición directa desde la Caja Central
                </span>
              </div>
              <button
                onClick={() => setShowAddProductModal(false)}
                className="w-8 h-8 rounded-full bg-gray-800 text-gray-400 hover:text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Buscador */}
            <div className="p-3 bg-[#181b20] border-b border-gray-800 space-y-2">
              <div className="relative">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Buscar producto..."
                  value={searchProductQuery}
                  onChange={(e) => setSearchProductQuery(e.target.value)}
                  className="w-full bg-[#14161a] border border-gray-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                <button
                  type="button"
                  onClick={() => setSelectedCategoryTab("all")}
                  className={`px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${
                    selectedCategoryTab === "all"
                      ? "bg-amber-500 text-black font-black"
                      : "bg-[#14161a] text-gray-400 hover:text-white"
                  }`}
                >
                  Todos
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategoryTab(cat.id)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${
                      selectedCategoryTab === cat.id
                        ? "bg-amber-500 text-black font-black"
                        : "bg-[#14161a] text-gray-400 hover:text-white"
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Lista de Platos */}
            <div className="p-3 space-y-2 flex-1 overflow-y-auto max-h-[40vh]">
              {filteredDishes.map(({ dish }) => (
                <div
                  key={dish.id}
                  className="p-2.5 bg-[#181b20] border border-gray-800 rounded-2xl flex items-center gap-3 shadow-sm"
                >
                  <div className="relative w-14 h-14 sm:w-16 sm:h-16 flex-shrink-0 rounded-xl overflow-hidden bg-gray-900 border border-gray-800">
                    <SmartImage
                      src={
                        dish.imageUrl ||
                        "https://images.unsplash.com/photo-1598103442097-8b74394b95c6?q=80&w=300&auto=format&fit=crop"
                      }
                      alt={dish.name}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <span className="text-xs font-extrabold text-white block truncate">
                      {dish.name}
                    </span>
                    <span className="text-xs font-black text-amber-400 block mt-0.5">
                      {formatPrice(dish.discountPrice && dish.discountPrice > 0 ? dish.discountPrice : dish.basePrice)}
                    </span>
                  </div>

                  {dish.portions && dish.portions.length > 0 ? (
                    <div className="flex gap-1.5 flex-wrap">
                      {dish.portions.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setStagedItems((prev) => [
                              ...prev,
                              {
                                dishId: dish.id,
                                dishName: dish.name,
                                portionLabel: p.label,
                                unitPrice: p.price,
                                quantity: 1,
                                notes: "",
                              },
                            ]);
                            toast.success(`+1 ${dish.name} (${p.label})`);
                          }}
                          className="px-2 py-1 bg-[#14161a] hover:bg-amber-500/20 border border-gray-700 rounded-lg text-[10px] font-bold text-gray-300 hover:text-amber-400 transition-all flex items-center gap-1 active:scale-95"
                        >
                          <span>{p.label}</span>
                          <span className="text-amber-400 font-extrabold">{formatPrice(p.price)}</span>
                          <Plus className="w-2.5 h-2.5" />
                        </button>
                      ))}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setStagedItems((prev) => [
                          ...prev,
                          {
                            dishId: dish.id,
                            dishName: dish.name,
                            unitPrice: dish.discountPrice && dish.discountPrice > 0 ? dish.discountPrice : dish.basePrice,
                            quantity: 1,
                            notes: "",
                          },
                        ]);
                        toast.success(`+1 ${dish.name}`);
                      }}
                      className="p-1.5 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 text-white rounded-xl font-bold text-xs flex items-center gap-1 px-3 shadow-md shadow-amber-500/20 active:scale-95 transition-all"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Agregar</span>
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* Ítems por confirmar */}
            {stagedItems.length > 0 && (
              <div className="p-3 bg-[#181b20] border-t border-gray-800 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-gray-300">
                  <span>Productos a cargar a la cuenta ({stagedItems.length}):</span>
                  <span className="text-amber-400 font-black">
                    {formatPrice(
                      stagedItems.reduce((acc, it) => acc + it.unitPrice * it.quantity, 0)
                    )}
                  </span>
                </div>

                <div className="max-h-28 overflow-y-auto space-y-1">
                  {stagedItems.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-2 bg-[#14161a] border border-gray-800 rounded-xl flex items-center justify-between text-xs"
                    >
                      <span className="font-bold text-white">
                        {item.dishName} {item.portionLabel ? `(${item.portionLabel})` : ""}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-amber-400 font-black">
                          {formatPrice(item.unitPrice * item.quantity)}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setStagedItems((prev) => prev.filter((_, i) => i !== idx));
                          }}
                          className="text-red-400 hover:text-red-300"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleSaveCashierOrder}
                  disabled={isActionLoading}
                  className="w-full py-3 bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 text-white font-black text-xs rounded-xl shadow-lg transition-all"
                >
                  {isActionLoading ? "Guardando en cuenta..." : "Confirmar Adición a la Cuenta"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL ANULAR ÍTEM CON MOTIVO (EXCLUSIVO CAJA) */}
      {itemToCancel && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 overflow-y-auto overscroll-contain animate-in fade-in"
          onClick={() => setItemToCancel(null)}
        >
          <div
            className="w-full max-w-sm max-h-[90dvh] overflow-y-auto overscroll-contain my-auto bg-[#14161a] border border-red-900/50 rounded-3xl p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 text-red-400">
              <ShieldAlert className="w-5 h-5" />
              <h3 className="text-sm font-black text-white">
                Anular Producto de la Cuenta
              </h3>
            </div>

            <p className="text-xs text-gray-300">
              Estás a punto de anular <strong className="text-white">&quot;{itemToCancel.name}&quot;</strong>.
              El total de la mesa se descontará automáticamente.
            </p>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-gray-400">
                Motivo de la anulación (Requerido) *
              </label>
              <textarea
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Ej: Cliente canceló antes de servir, error de digitación..."
                rows={2}
                className="w-full bg-[#181b20] border border-gray-800 rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-red-500"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setItemToCancel(null)}
                className="flex-1 py-2.5 bg-gray-800 hover:bg-gray-700 text-gray-300 font-bold text-xs rounded-xl"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleCancelItem}
                disabled={isActionLoading || !cancelReason.trim()}
                className="flex-1 py-2.5 bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white font-black text-xs rounded-xl shadow-lg shadow-red-600/30"
              >
                {isActionLoading ? "Anulando..." : "Confirmar Anulación"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL NUEVO MESERO */}
      {showNewWaiterModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 overflow-y-auto overscroll-contain animate-in fade-in"
          onClick={() => setShowNewWaiterModal(false)}
        >
          <form
            onSubmit={handleCreateWaiter}
            className="w-full max-w-sm max-h-[90dvh] overflow-y-auto overscroll-contain my-auto bg-[#14161a] border border-gray-800 rounded-3xl p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-amber-400" />
                <span>Registrar Nuevo Mesero</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowNewWaiterModal(false)}
                className="w-7 h-7 rounded-full bg-gray-800 text-gray-400 hover:text-white flex items-center justify-center"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-gray-400">
                  Nombre del Mesero *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Andrés Gómez"
                  value={newWaiterName}
                  onChange={(e) => setNewWaiterName(e.target.value)}
                  className="w-full bg-[#181b20] border border-gray-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-gray-400">
                  PIN de Acceso (4 dígitos) *
                </label>
                <input
                  type="password"
                  maxLength={4}
                  required
                  placeholder="Ej: 4321"
                  value={newWaiterPin}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, "");
                    setNewWaiterPin(val);
                  }}
                  className="w-full bg-[#181b20] border border-gray-800 rounded-xl px-3 py-2 text-xs text-white font-mono tracking-widest focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewWaiterModal(false)}
                className="flex-1 py-2.5 bg-gray-800 hover:bg-gray-700 text-gray-300 font-bold text-xs rounded-xl"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isActionLoading || newWaiterPin.length !== 4}
                className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-black font-black text-xs rounded-xl shadow-lg shadow-amber-500/20"
              >
                {isActionLoading ? "Creando..." : "Guardar Mesero"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL PARA ASIGNAR O TRANSFERIR MESERO A LA MESA (ADMIN) */}
      {showAssignWaiterModal && selectedTable?.session && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 overflow-y-auto overscroll-contain animate-in fade-in"
          onClick={() => setShowAssignWaiterModal(false)}
        >
          <div
            className="w-full max-w-md max-h-[90dvh] overflow-y-auto overscroll-contain my-auto bg-[#14161a] border border-gray-800 rounded-3xl p-5 sm:p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-gray-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center font-black">
                  <UserCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-white">
                    Asignar / Transferir Mesero
                  </h3>
                  <span className="text-xs text-gray-400">
                    Mesa #{selectedTable.tableNumber} • Comanda en curso
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAssignWaiterModal(false)}
                className="w-7 h-7 rounded-full bg-gray-800 text-gray-400 hover:text-white flex items-center justify-center transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <p className="text-xs text-gray-300">
              Selecciona el mesero que se encargará de atender esta mesa. La mesa aparecerá inmediatamente en su pestaña <strong>&quot;Mis Mesas&quot;</strong> en su celular.
            </p>

            {/* Lista de Meseros Activos */}
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {waiters.filter((w) => w.isActive).length === 0 ? (
                <div className="text-center py-6 text-gray-400 text-xs">
                  No hay meseros activos configurados en el sistema.
                </div>
              ) : (
                waiters
                  .filter((w) => w.isActive)
                  .map((w) => {
                    const isCurrent = selectedTable.session?.waiterId === w.id;
                    const assignedTablesCount = tablesData.filter(
                      (t) => t.session?.waiterId === w.id && t.status !== "CLOSED"
                    ).length;

                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => handleAssignWaiter(selectedTable.session!.id, w.id)}
                        disabled={isActionLoading}
                        className={`w-full p-3 rounded-2xl border text-left flex items-center justify-between transition-all ${
                          isCurrent
                            ? "bg-amber-500/15 border-amber-500/60 ring-1 ring-amber-500/50"
                            : "bg-[#181b20] border-gray-800 hover:border-gray-700 hover:bg-[#1f2329]"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm uppercase ${
                              isCurrent
                                ? "bg-amber-500 text-black shadow-md shadow-amber-500/20"
                                : "bg-gray-800 text-gray-300 border border-gray-700"
                            }`}
                          >
                            {w.name.slice(0, 2)}
                          </div>
                          <div>
                            <span className="text-xs font-black text-white block">
                              {w.name}
                            </span>
                            <span className="text-[10px] text-gray-400 block">
                              {assignedTablesCount === 0
                                ? "Sin mesas a cargo en este momento"
                                : `${assignedTablesCount} mesa(s) a cargo`}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {isCurrent ? (
                            <span className="px-2.5 py-1 bg-amber-500/20 text-amber-300 text-[10px] font-black rounded-lg border border-amber-500/30 flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3 text-amber-400" />
                              <span>Asignado</span>
                            </span>
                          ) : (
                            <span className="px-3 py-1.5 bg-gray-800 hover:bg-gray-700 text-gray-300 text-[11px] font-bold rounded-xl border border-gray-700">
                              Asignar
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })
              )}

              {/* Opción de Dejar Sin Mesero (Atendido en Caja) */}
              <button
                type="button"
                onClick={() => handleAssignWaiter(selectedTable.session!.id, null)}
                disabled={isActionLoading}
                className={`w-full p-3 rounded-2xl border text-left flex items-center justify-between transition-all ${
                  !selectedTable.session.waiterId
                    ? "bg-blue-950/20 border-blue-500/50 ring-1 ring-blue-500/40"
                    : "bg-[#14161a] border-dashed border-gray-800 hover:border-gray-700"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gray-800/80 text-gray-400 border border-gray-700 flex items-center justify-center font-bold text-xs">
                    Caja
                  </div>
                  <div>
                    <span className="text-xs font-bold text-gray-300 block">
                      Atención Directa en Caja
                    </span>
                    <span className="text-[10px] text-gray-500 block">
                      Sin mesero asignado
                    </span>
                  </div>
                </div>

                {!selectedTable.session.waiterId && (
                  <span className="px-2.5 py-1 bg-blue-500/20 text-blue-300 text-[10px] font-black rounded-lg border border-blue-500/30 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-blue-400" />
                    <span>Actual</span>
                  </span>
                )}
              </button>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => setShowAssignWaiterModal(false)}
                className="w-full py-2.5 bg-gray-800 hover:bg-gray-700 text-gray-300 font-bold text-xs rounded-xl"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL EDITAR MESERO */}
      {editingWaiter && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 overflow-y-auto overscroll-contain animate-in fade-in"
          onClick={() => setEditingWaiter(null)}
        >
          <form
            onSubmit={handleUpdateWaiter}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm max-h-[90dvh] overflow-y-auto overscroll-contain my-auto bg-[#14161a] border border-gray-800 rounded-3xl p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-gray-800 pb-3">
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-amber-400" />
                <span>Editar Mesero</span>
              </h3>
              <button
                type="button"
                onClick={() => setEditingWaiter(null)}
                className="w-7 h-7 rounded-full bg-gray-800 text-gray-400 hover:text-white flex items-center justify-center"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-gray-400">
                  Nombre Completo *
                </label>
                <input
                  type="text"
                  required
                  value={editWaiterName}
                  onChange={(e) => setEditWaiterName(e.target.value)}
                  className="w-full bg-[#181b20] border border-gray-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-gray-400">
                  Nuevo PIN de Acceso (opcional, 4 dígitos)
                </label>
                <input
                  type="password"
                  maxLength={4}
                  placeholder="•••• (Dejar vacío para conservar actual)"
                  value={editWaiterPin}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, "");
                    setEditWaiterPin(val);
                  }}
                  className="w-full bg-[#181b20] border border-gray-800 rounded-xl px-3 py-2 text-xs text-white font-mono tracking-widest focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingWaiter(null)}
                className="flex-1 py-2.5 bg-gray-800 hover:bg-gray-700 text-gray-300 font-bold text-xs rounded-xl"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isActionLoading || (editWaiterPin.length > 0 && editWaiterPin.length !== 4)}
                className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-black font-black text-xs rounded-xl shadow-lg shadow-amber-500/20"
              >
                {isActionLoading ? "Guardando..." : "Guardar Cambios"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL CREAR NUEVA MESA */}
      {showNewTableModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 overflow-y-auto overscroll-contain animate-in fade-in"
          onClick={() => setShowNewTableModal(false)}
        >
          <form
            onSubmit={handleCreateTable}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm max-h-[90dvh] overflow-y-auto overscroll-contain my-auto bg-[#14161a] border border-gray-800 rounded-3xl p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-gray-800 pb-3">
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-amber-400" />
                <span>Crear Nueva Mesa</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowNewTableModal(false)}
                className="w-7 h-7 rounded-full bg-gray-800 text-gray-400 hover:text-white flex items-center justify-center"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-gray-400">
                  Número o Identificador de Mesa *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej: 16, Terraza 1, Barra 2"
                  value={newTableNumber}
                  onChange={(e) => setNewTableNumber(e.target.value)}
                  className="w-full bg-[#181b20] border border-gray-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500 font-bold"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-gray-400">
                  Ubicación o Etiqueta Opcional
                </label>
                <input
                  type="text"
                  placeholder="Ej: Salón Principal, Balcón, VIP"
                  value={newTableLabel}
                  onChange={(e) => setNewTableLabel(e.target.value)}
                  className="w-full bg-[#181b20] border border-gray-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewTableModal(false)}
                className="flex-1 py-2.5 bg-gray-800 hover:bg-gray-700 text-gray-300 font-bold text-xs rounded-xl"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isActionLoading || !newTableNumber.trim()}
                className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-black font-black text-xs rounded-xl shadow-lg shadow-amber-500/20"
              >
                {isActionLoading ? "Creando..." : "Crear Mesa"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL EDITAR MESA EXISTENTE */}
      {editingTable && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 overflow-y-auto overscroll-contain animate-in fade-in"
          onClick={() => setEditingTable(null)}
        >
          <form
            onSubmit={handleUpdateTable}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm max-h-[90dvh] overflow-y-auto overscroll-contain my-auto bg-[#14161a] border border-gray-800 rounded-3xl p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-gray-800 pb-3">
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-amber-400" />
                <span>Editar Mesa #{editingTable.tableNumber}</span>
              </h3>
              <button
                type="button"
                onClick={() => setEditingTable(null)}
                className="w-7 h-7 rounded-full bg-gray-800 text-gray-400 hover:text-white flex items-center justify-center"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-gray-400">
                  Número o Identificador de Mesa *
                </label>
                <input
                  type="text"
                  required
                  value={editTableNumber}
                  onChange={(e) => setEditTableNumber(e.target.value)}
                  className="w-full bg-[#181b20] border border-gray-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500 font-bold"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-gray-400">
                  Ubicación o Etiqueta Opcional
                </label>
                <input
                  type="text"
                  placeholder="Ej: Salón Principal, Balcón, VIP"
                  value={editTableLabel}
                  onChange={(e) => setEditTableLabel(e.target.value)}
                  className="w-full bg-[#181b20] border border-gray-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingTable(null)}
                className="flex-1 py-2.5 bg-gray-800 hover:bg-gray-700 text-gray-300 font-bold text-xs rounded-xl"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isActionLoading || !editTableNumber.trim()}
                className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-black font-black text-xs rounded-xl shadow-lg shadow-amber-500/20"
              >
                {isActionLoading ? "Guardando..." : "Guardar Cambios"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL DE SELECCIÓN DE NUEVA FORMA DE PAGO */}
      {editingPaymentSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto overscroll-contain animate-in fade-in duration-200">
          <div className="w-full max-w-sm max-h-[90dvh] overflow-y-auto overscroll-contain my-auto bg-[#12141a] border border-gray-800 rounded-3xl p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-gray-800">
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-black text-white">
                  Cambiar Forma de Pago
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingPaymentSession(null)}
                className="text-gray-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-2xl bg-gray-900/60 border border-gray-800 flex justify-between items-center text-xs">
              <span className="font-bold text-gray-300">{editingPaymentSession.tableNumber}</span>
              <span className="font-black text-amber-400">{formatPrice(editingPaymentSession.total)}</span>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-400">
                Selecciona la forma de pago real:
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedNewPaymentMethod("CASH")}
                  className={`p-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition-all ${
                    selectedNewPaymentMethod === "CASH"
                      ? "bg-amber-500/20 border-amber-500 text-amber-400 font-black"
                      : "bg-[#181b22] border-gray-800 text-gray-300 hover:border-gray-700"
                  }`}
                >
                  <DollarSign className="w-4 h-4 text-emerald-400" />
                  <span>Efectivo</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedNewPaymentMethod("NEQUI")}
                  className={`p-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition-all ${
                    selectedNewPaymentMethod === "NEQUI"
                      ? "bg-purple-500/20 border-purple-500 text-purple-300 font-black"
                      : "bg-[#181b22] border-gray-800 text-gray-300 hover:border-gray-700"
                  }`}
                >
                  <Wallet className="w-4 h-4 text-purple-400" />
                  <span>Nequi / Daviplata</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedNewPaymentMethod("CARD")}
                  className={`p-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition-all ${
                    selectedNewPaymentMethod === "CARD"
                      ? "bg-blue-500/20 border-blue-500 text-blue-300 font-black"
                      : "bg-[#181b22] border-gray-800 text-gray-300 hover:border-gray-700"
                  }`}
                >
                  <CreditCard className="w-4 h-4 text-blue-400" />
                  <span>Datáfono / Tarjeta</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedNewPaymentMethod("MIXED")}
                  className={`p-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition-all ${
                    selectedNewPaymentMethod === "MIXED"
                      ? "bg-emerald-500/20 border-emerald-500 text-emerald-300 font-black"
                      : "bg-[#181b22] border-gray-800 text-gray-300 hover:border-gray-700"
                  }`}
                >
                  <RotateCcw className="w-4 h-4 text-emerald-400" />
                  <span>Pago Mixto</span>
                </button>
              </div>
            </div>

            {selectedNewPaymentMethod === "MIXED" && (
              <div className="space-y-2 p-3 bg-gray-900/40 rounded-2xl border border-gray-800 text-xs">
                <div>
                  <label className="text-[10px] text-gray-400 block mb-1">Monto en Efectivo ($):</label>
                  <input
                    type="number"
                    value={mixedCashAmount}
                    onChange={(e) => {
                      const cash = Math.max(0, parseInt(e.target.value, 10) || 0);
                      setMixedCashAmount(cash);
                      setMixedTransferAmount(Math.max(0, editingPaymentSession.total - cash));
                    }}
                    className="w-full bg-[#14161a] border border-gray-700 rounded-xl px-3 py-1.5 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-gray-400 block mb-1">Monto en Transferencia ($):</label>
                  <input
                    type="number"
                    value={mixedTransferAmount}
                    onChange={(e) => {
                      const trans = Math.max(0, parseInt(e.target.value, 10) || 0);
                      setMixedTransferAmount(trans);
                      setMixedCashAmount(Math.max(0, editingPaymentSession.total - trans));
                    }}
                    className="w-full bg-[#14161a] border border-gray-700 rounded-xl px-3 py-1.5 text-white font-mono"
                  />
                </div>
              </div>
            )}

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingPaymentSession(null)}
                className="flex-1 py-2.5 bg-gray-800 hover:bg-gray-700 text-gray-300 font-bold text-xs rounded-xl"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmEditPaymentSelection}
                className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-black text-xs rounded-xl shadow-lg shadow-blue-500/20"
              >
                Continuar a Autorización
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
