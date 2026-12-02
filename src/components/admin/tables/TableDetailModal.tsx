"use client";

import {
  Plus,
  Clock,
  CheckCircle2,
  AlertCircle,
  Trash2,
  X,
  CreditCard,
  ArrowRightLeft,
  DollarSign,
  UserCheck,
  Edit2,
  Smartphone,
  Layers,
} from "lucide-react";
import { ModalPortal } from "@/components/common/ModalPortal";
import { formatPrice, formatTime } from "@/lib/formatters";
import type { TableCardData } from "@/types";
import { TABLE_ACTIVE_BILLS, TABLE_BILL_CONFIG } from "./constants";

interface TableDetailModalProps {
  selectedTable: TableCardData | null;
  showAddProductModal: boolean;
  itemToCancel: { id: string; name: string } | null;
  showTransferModal: boolean;
  isActionLoading: boolean;
  checkoutPaymentMethod: "CASH" | "NEQUI" | "CARD" | "MIXED";
  setCheckoutPaymentMethod: (m: "CASH" | "NEQUI" | "CARD" | "MIXED") => void;
  tableSelectedBills: number[];
  tableMixedCash: number;
  setTableMixedCash: (v: number) => void;
  tableMixedTransfer: number;
  setTableMixedTransfer: (v: number) => void;
  tableTotalCashReceived: number;
  tableCashChange: number;
  handleAddTableBill: (amount: number) => void;
  handleRemoveTableBillAt: (index: number) => void;
  handleSetExactTableCash: () => void;
  handleResetTableBills: () => void;
  onClose: () => void;
  onOpenAddProduct: () => void;
  onOpenTransfer: () => void;
  onOpenAssignWaiter: () => void;
  onEditTable: (table: TableCardData) => void;
  onDeleteTable: (table: TableCardData) => void;
  onConfirmOrder: (sessionId: string, action: "CONFIRM" | "REJECT") => void;
  onCancelItemSelect: (item: { id: string; name: string }) => void;
  onMarkDelivered: (sessionId: string) => void;
  onCheckoutAndFree: (sessionId: string, tableNumber: string) => void;
}

export function TableDetailModal({
  selectedTable,
  showAddProductModal,
  itemToCancel,
  showTransferModal,
  isActionLoading,
  checkoutPaymentMethod,
  setCheckoutPaymentMethod,
  tableSelectedBills,
  tableMixedCash,
  setTableMixedCash,
  tableMixedTransfer,
  setTableMixedTransfer,
  tableTotalCashReceived,
  tableCashChange,
  handleAddTableBill,
  handleRemoveTableBillAt,
  handleSetExactTableCash,
  handleResetTableBills,
  onClose,
  onOpenAddProduct,
  onOpenTransfer,
  onOpenAssignWaiter,
  onEditTable,
  onDeleteTable,
  onConfirmOrder,
  onCancelItemSelect,
  onMarkDelivered,
  onCheckoutAndFree,
}: TableDetailModalProps) {
  return (
    <ModalPortal>
      {selectedTable && !showAddProductModal && !itemToCancel && !showTransferModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto overscroll-contain animate-in fade-in"
          onClick={() => onClose()}
        >
          <div
            className={`w-full ${
              selectedTable.session ? "max-w-5xl" : "max-w-xl"
            } max-h-[90dvh] sm:max-h-[92vh] overflow-y-auto overscroll-contain my-auto bg-[#111319] border border-gray-800 rounded-3xl p-4 sm:p-6 shadow-2xl space-y-4`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* CASO 1: MESA LIBRE (SIN COMANDA) */}
            {selectedTable.status === "FREE" && (
              <div className="space-y-4">
                {/* Header Mesa Libre */}
                <div className="flex items-center justify-between border-b border-gray-800 pb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center font-black text-xl shadow-md">
                      #{selectedTable.tableNumber}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base sm:text-lg font-black text-white">
                          Mesa #{selectedTable.tableNumber}
                        </h3>
                        <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-700">
                          LIBRE
                        </span>
                      </div>
                      <span className="text-xs text-gray-400">
                        Mesa disponible sin comanda activa
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onEditTable(selectedTable);}}
                      title="Editar número o nombre de esta mesa"
                      className="p-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white transition-all active:scale-95 flex items-center gap-1.5 text-xs font-bold"
                    >
                      <Edit2 className="w-3.5 h-3.5 text-amber-400" />
                      <span className="hidden sm:inline">Editar Mesa</span>
                    </button>

                    {selectedTable.id && (
                      <button
                        type="button"
                        onClick={() => onDeleteTable(selectedTable)}
                        title="Eliminar esta mesa permanentemente"
                        className="p-2 rounded-xl bg-red-950/40 hover:bg-red-900/60 border border-red-800/40 text-red-400 transition-all active:scale-95 flex items-center gap-1.5 text-xs font-bold"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Eliminar</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onClose()}
                      className="w-8 h-8 rounded-full bg-gray-800 text-gray-400 hover:text-white flex items-center justify-center transition-colors"
                      title="Cerrar y volver al salón"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="py-8 text-center space-y-4">
                  <div className="w-16 h-16 rounded-full bg-emerald-950/40 border border-emerald-800/60 text-emerald-400 flex items-center justify-center mx-auto text-2xl font-black">
                    🟢
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-sm font-black text-white">Esta mesa está libre</h4>
                    <p className="text-xs text-gray-400 max-w-sm mx-auto">
                      Puedes abrirla y comenzar a cargar productos directamente desde la caja.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onOpenAddProduct();
                    }}
                    className="px-6 py-3.5 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 text-white font-extrabold text-xs rounded-2xl flex items-center justify-center gap-2 shadow-xl shadow-amber-500/25 active:scale-95 transition-all mx-auto"
                  >
                    <Plus className="w-4 h-4" />
                    <span>+ Abrir Mesa y Tomar Comanda</span>
                  </button>
                </div>
              </div>
            )}

            {/* CASO 2: PEDIDO QR POR CONFIRMAR SIN SESION PREVIA */}
            {selectedTable.status === "PENDING_CONFIRMATION" && !selectedTable.session && (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-gray-800 pb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/40 flex items-center justify-center font-black text-xl shadow-md">
                      #{selectedTable.tableNumber}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base sm:text-lg font-black text-white">
                          Mesa #{selectedTable.tableNumber}
                        </h3>
                        <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-amber-950 text-amber-300 border border-amber-600 animate-pulse">
                          QR POR CONFIRMAR
                        </span>
                      </div>
                      <span className="text-xs text-gray-400">
                        Pedido de cliente esperando confirmación
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onClose()}
                    className="w-8 h-8 rounded-full bg-gray-800 text-gray-400 hover:text-white flex items-center justify-center"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* CASO 3: MESA CON COMANDA ACTIVA - DISEÑO A DOS COLUMNAS FIEL A REFERENCIA */}
            {selectedTable.session && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* COLUMNA IZQUIERDA: INFORMACIÓN, MESERO Y LISTA DE COMANDA (7 COLS) */}
                <div className="lg:col-span-7 space-y-3.5">
                  {/* Header de la Mesa */}
                  <div className="flex items-center justify-between border-b border-gray-800/80 pb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-black flex items-center justify-center font-black text-xl shadow-lg shadow-amber-500/20 flex-shrink-0">
                        #{selectedTable.tableNumber}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-base sm:text-lg font-black text-white">
                            Mesa #{selectedTable.tableNumber}
                          </h3>
                          <span
                            className={`text-[10px] font-black px-2.5 py-0.5 rounded-full ${
                              selectedTable.status === "PENDING_CONFIRMATION"
                                ? "bg-amber-950 text-amber-300 border border-amber-600 animate-pulse"
                                : selectedTable.status === "BILL_REQUESTED"
                                ? "bg-purple-950 text-purple-300 border border-purple-600"
                                : "bg-blue-950 text-blue-300 border border-blue-600"
                            }`}
                          >
                            {selectedTable.status === "PENDING_CONFIRMATION"
                              ? "QR POR CONFIRMAR"
                              : selectedTable.status === "BILL_REQUESTED"
                              ? "PIDIENDO CUENTA"
                              : "OCUPADA"}
                          </span>
                        </div>
                        <span className="text-xs text-gray-400 block">
                          Atendido por: {selectedTable.session.waiter?.name || "Sin asignar"}
                          {selectedTable.minutesOpen !== null
                            ? ` • Abierta hace ${selectedTable.minutesOpen} min`
                            : ""}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onEditTable(selectedTable);}}
                        title="Editar número o nombre de esta mesa"
                        className="p-2 rounded-xl bg-gray-800/90 hover:bg-gray-700 text-gray-300 hover:text-white transition-all active:scale-95 flex items-center gap-1.5 text-xs font-bold border border-gray-700/60"
                      >
                        <Edit2 className="w-3.5 h-3.5 text-amber-400" />
                        <span className="hidden sm:inline">Editar Mesa</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onClose()}
                        className="w-8 h-8 rounded-full bg-gray-800/90 hover:bg-gray-700 text-gray-400 hover:text-white flex items-center justify-center transition-colors border border-gray-700/60"
                        title="Cerrar y volver al salón"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Banner QR si está pendiente de confirmación */}
                  {selectedTable.status === "PENDING_CONFIRMATION" && (
                    <div className="p-3 bg-amber-500/15 border border-amber-500/50 rounded-2xl space-y-2">
                      <div className="flex items-center gap-2 text-xs text-amber-200 font-bold">
                        <AlertCircle className="w-4 h-4 text-amber-400 flex-shrink-0 animate-bounce" />
                        <span>Pedido enviado por cliente desde QR pendiente por marchar a cocina.</span>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => onConfirmOrder(selectedTable.session!.id, "CONFIRM")}
                          disabled={isActionLoading}
                          className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs rounded-xl shadow-lg transition-all"
                        >
                          Confirmar y Marchar a Cocina
                        </button>
                        <button
                          type="button"
                          onClick={() => onConfirmOrder(selectedTable.session!.id, "REJECT")}
                          disabled={isActionLoading}
                          className="px-3 py-2 bg-red-950 hover:bg-red-900 text-red-300 font-bold text-xs rounded-xl border border-red-800 transition-all"
                        >
                          Rechazar
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Tarjeta Mesero Responsable */}
                  <div className="p-3 bg-[#151821] border border-gray-800 rounded-2xl flex items-center justify-between gap-3 shadow-sm">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 flex-shrink-0">
                        <UserCheck className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] uppercase font-bold text-gray-400 block tracking-wider">
                          MESERO RESPONSABLE
                        </span>
                        <span className="text-xs font-black text-white truncate block">
                          {selectedTable.session.waiter?.name
                            ? `👤 ${selectedTable.session.waiter.name}`
                            : "⚠️ Sin mesero asignado (Atendido en Caja)"}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenAssignWaiter()}
                      className="px-3 py-1.5 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-bold rounded-xl transition-all flex items-center gap-1 flex-shrink-0 active:scale-95"
                    >
                      <span>{selectedTable.session.waiter ? "Transferir >" : "Asignar >"}</span>
                    </button>
                  </div>

                  {/* 3 Botones de Operación de la Mesa */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onOpenAddProduct();
                      }}
                      className="py-2.5 px-2 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-all active:scale-95 text-center"
                    >
                      <Plus className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                      <span className="truncate">+ Agregar Productos</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenAssignWaiter()}
                      className="py-2.5 px-2 bg-emerald-950/40 hover:bg-emerald-900/50 border border-emerald-700/50 text-emerald-300 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-all active:scale-95 text-center"
                    >
                      <UserCheck className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                      <span className="truncate">
                        {selectedTable.session.waiter ? "Transferir Mesero" : "Asignar Mesero"}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenTransfer()}
                      className="col-span-2 sm:col-span-1 py-2.5 px-2 bg-[#181b20] hover:bg-gray-800 border border-gray-700/60 text-gray-300 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-all active:scale-95 text-center"
                    >
                      <ArrowRightLeft className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" />
                      <span className="truncate">Cambiar Mesa</span>
                    </button>
                  </div>

                  {/* Detalle de Productos en la Comanda */}
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-wider block">
                      PRODUCTOS EN LA COMANDA ({selectedTable.session.items.filter((i) => i.status !== "CANCELLED").length}):
                    </span>

                    <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                      {selectedTable.session.items.map((item) => {
                        const isCancelled = item.status === "CANCELLED";
                        const itemDate = formatTime(item.createdAt);

                        return (
                          <div
                            key={item.id}
                            className={`p-3 rounded-2xl border flex items-center justify-between gap-3 text-xs ${
                              isCancelled
                                ? "bg-red-950/20 border-red-900/30 opacity-60 line-through"
                                : "bg-[#151821] border-gray-800"
                            }`}
                          >
                            <div className="space-y-0.5 flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-black text-white text-sm">
                                  {item.quantity}x {item.dishName}
                                </span>
                                {item.portionLabel && (
                                  <span className="text-[10px] px-1.5 py-0.2 bg-amber-500/20 text-amber-300 rounded font-bold">
                                    {item.portionLabel}
                                  </span>
                                )}
                                {isCancelled && (
                                  <span className="text-[10px] text-red-400 font-bold no-underline">
                                    [ANULADO: {item.cancelledReason || "Sin motivo"}]
                                  </span>
                                )}
                              </div>

                              {item.notes && (
                                <span className="text-[10px] text-gray-400 italic block">
                                  Nota: &quot;{item.notes}&quot;
                                </span>
                              )}

                              <div className="flex items-center gap-2 text-[10px] text-gray-500">
                                <span>🕒 {itemDate}</span>
                                <span>•</span>
                                <span>Ronda {item.round}</span>
                                <span>•</span>
                                <span>Origen: {item.addedByName || item.addedBy}</span>
                              </div>
                            </div>

                            <div className="flex items-center gap-3">
                              <span
                                className={`text-sm font-black ${
                                  isCancelled ? "text-gray-500" : "text-amber-400"
                                }`}
                              >
                                {formatPrice(item.subtotal)}
                              </span>

                              {/* Botón de anular exclusivo de caja */}
                              {!isCancelled && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onCancelItemSelect({ id: item.id, name: item.dishName })
                                  }
                                  title="Anular este ítem de la comanda"
                                  className="w-7 h-7 rounded-lg bg-red-950/40 hover:bg-red-900/60 border border-red-800/40 text-red-300 flex items-center justify-center transition-all"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Banner y Botón de Marcar como Entregado en Mesa si hay adición */}
                  {selectedTable.hasPendingDelivery && (
                    <div className="p-3 bg-amber-950/40 border border-amber-500/40 rounded-2xl flex items-center justify-between gap-3 shadow-sm">
                      <div className="flex items-center gap-2 min-w-0">
                        <Clock className="w-4 h-4 text-amber-400 flex-shrink-0 animate-pulse" />
                        <div className="min-w-0">
                          <span className="text-xs font-bold text-amber-200 block truncate">
                            {selectedTable.deliveryState === "PENDING_ADDITION"
                              ? "Adición pendiente por entregar"
                              : "Pedido pendiente por entregar"}
                          </span>
                          <span className="text-[10px] text-gray-400 block">
                            En preparación en cocina hace {selectedTable.pendingWaitMinutes || 0} min
                            {(selectedTable.pendingWaitMinutes || 0) >= 5 && (
                              <strong className="text-amber-400 font-bold ml-1">
                                (Demorado &gt; 5m)
                              </strong>
                            )}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onMarkDelivered(selectedTable.session!.id)}
                        disabled={isActionLoading}
                        className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs rounded-xl shadow-md transition-all active:scale-95 flex items-center gap-1.5 flex-shrink-0"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Marcar Entregado</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* COLUMNA DERECHA: PANEL DEDICADO DE COBRO (5 COLS - IDÉNTICO A LA IMAGEN) */}
                <div className="lg:col-span-5 bg-[#0e1118] border border-gray-800 rounded-3xl p-5 sm:p-6 shadow-xl flex flex-col justify-between space-y-4">
                  {/* Encabezado: TOTAL A COBRAR + Precio Ámbar Grande + Badge Mesa */}
                  <div className="flex items-center justify-between pb-3 border-b border-gray-800/80">
                    <div>
                      <span className="text-[11px] font-black text-gray-400 uppercase tracking-wider block">
                        TOTAL A COBRAR
                      </span>
                      <span className="text-3xl sm:text-4xl font-black text-[#ffb703] tracking-tight">
                        {formatPrice(selectedTable.session.total)}
                      </span>
                    </div>
                    <span className="text-xs font-bold text-blue-300 bg-[#162032] border border-blue-500/30 px-3 py-1 rounded-full shadow-sm">
                      Mesa #{selectedTable.tableNumber}
                    </span>
                  </div>

                  {/* Selector de 4 Formas de Pago */}
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-black uppercase tracking-wider text-gray-400 block">
                      FORMA DE PAGO:
                    </span>
                    <div className="grid grid-cols-4 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setCheckoutPaymentMethod("CASH")}
                        className={`py-2 px-1 rounded-2xl text-xs flex items-center justify-center gap-1 transition-all ${
                          checkoutPaymentMethod === "CASH"
                            ? "bg-[#ff8a00] text-black font-black shadow-lg shadow-amber-500/20"
                            : "bg-[#181b22] text-gray-400 hover:text-white border border-gray-800 font-bold"
                        }`}
                      >
                        <DollarSign className="w-3.5 h-3.5" />
                        <span>Efectivo</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setCheckoutPaymentMethod("NEQUI")}
                        className={`py-2 px-1 rounded-2xl text-xs flex items-center justify-center gap-1 transition-all ${
                          checkoutPaymentMethod === "NEQUI"
                            ? "bg-purple-600 text-white font-black shadow-lg shadow-purple-600/20"
                            : "bg-[#181b22] text-gray-400 hover:text-white border border-gray-800 font-bold"
                        }`}
                      >
                        <Smartphone className="w-3.5 h-3.5" />
                        <span>Nequi</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setCheckoutPaymentMethod("CARD")}
                        className={`py-2 px-1 rounded-2xl text-xs flex items-center justify-center gap-1 transition-all ${
                          checkoutPaymentMethod === "CARD"
                            ? "bg-blue-600 text-white font-black shadow-lg shadow-blue-600/20"
                            : "bg-[#181b22] text-gray-400 hover:text-white border border-gray-800 font-bold"
                        }`}
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        <span>Tarjeta</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setCheckoutPaymentMethod("MIXED")}
                        className={`py-2 px-1 rounded-2xl text-xs flex items-center justify-center gap-1 transition-all ${
                          checkoutPaymentMethod === "MIXED"
                            ? "bg-indigo-600 text-white font-black shadow-lg shadow-indigo-600/20"
                            : "bg-[#181b22] text-gray-400 hover:text-white border border-gray-800 font-bold"
                        }`}
                      >
                        <Layers className="w-3.5 h-3.5" />
                        <span>Mixto</span>
                      </button>
                    </div>
                  </div>

                  {/* Panel Informativo Nequi */}
                  {checkoutPaymentMethod === "NEQUI" && (
                    <div className="bg-[#1a172e] border border-indigo-500/40 rounded-2xl p-3 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[10px] font-black text-indigo-300 uppercase tracking-wider flex items-center gap-1.5">
                          <Smartphone className="w-3.5 h-3.5 text-indigo-400" />
                          Pago Digital Nequi / Daviplata
                        </span>
                        <span className="text-xs font-black text-indigo-200">
                          {formatPrice(selectedTable.session.total)}
                        </span>
                      </div>
                      <div className="bg-[#111022] rounded-xl p-2.5 text-[11px] text-gray-300 space-y-1 border border-indigo-500/20">
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-gray-400">Total a transferir:</span>
                          <span className="font-black text-emerald-400">
                            {formatPrice(selectedTable.session.total)}
                          </span>
                        </div>
                        <p className="text-[10px] text-gray-400 pt-1">
                          📱 Solicite al cliente el comprobante de transferencia y verifique la acreditación en la cuenta del asadero antes de liberar la mesa.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Panel Informativo Tarjeta */}
                  {checkoutPaymentMethod === "CARD" && (
                    <div className="bg-[#0f1d2a] border border-sky-500/40 rounded-2xl p-3 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[10px] font-black text-sky-300 uppercase tracking-wider flex items-center gap-1.5">
                          <CreditCard className="w-3.5 h-3.5 text-sky-400" />
                          Datáfono / Tarjeta
                        </span>
                        <span className="text-xs font-black text-sky-200">
                          {formatPrice(selectedTable.session.total)}
                        </span>
                      </div>
                      <div className="bg-[#0a151f] rounded-xl p-2.5 text-[11px] text-gray-300 space-y-1 border border-sky-500/20">
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-gray-400">Total a pasar por datáfono:</span>
                          <span className="font-black text-emerald-400">
                            {formatPrice(selectedTable.session.total)}
                          </span>
                        </div>
                        <p className="text-[10px] text-gray-400 pt-1">
                          💳 Ingrese el valor en el datáfono físico y confirme la aprobación del voucher antes de liberar la mesa.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Panel Configuración Pago Mixto */}
                  {checkoutPaymentMethod === "MIXED" && (
                    <div className="bg-[#161a29] border border-indigo-500/30 rounded-2xl p-2.5 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black text-indigo-300 uppercase tracking-wider flex items-center gap-1.5">
                          <Layers className="w-3.5 h-3.5 text-indigo-400" />
                          División de Pago Mixto
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const tot = selectedTable.session!.total;
                            const half = Math.floor(tot / 2000) * 1000;
                            setTableMixedCash(half);
                            setTableMixedTransfer(Math.max(0, tot - half));
                          }}
                          className="text-[10px] font-bold text-amber-400 hover:underline"
                        >
                          Dividir 50% / 50%
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="bg-[#0f121d] p-2 rounded-xl border border-gray-800">
                          <label className="text-[10px] text-gray-400 block font-bold mb-1">
                            💵 Parte Efectivo:
                          </label>
                          <div className="flex items-center gap-1">
                            <span className="text-gray-400 font-bold">$</span>
                            <input
                              type="number"
                              step={1000}
                              min={0}
                              max={selectedTable.session.total}
                              value={tableMixedCash || ""}
                              onChange={(e) => {
                                const tot = selectedTable.session!.total;
                                const val = Math.min(tot, Math.max(0, Number(e.target.value) || 0));
                                setTableMixedCash(val);
                                setTableMixedTransfer(Math.max(0, tot - val));
                              }}
                              className="w-full bg-transparent text-amber-400 font-black text-sm outline-none"
                              placeholder="0"
                            />
                          </div>
                        </div>

                        <div className="bg-[#0f121d] p-2 rounded-xl border border-gray-800">
                          <label className="text-[10px] text-gray-400 block font-bold mb-1">
                            📱 Parte Digital (Nequi):
                          </label>
                          <div className="flex items-center gap-1">
                            <span className="text-gray-400 font-bold">$</span>
                            <input
                              type="number"
                              step={1000}
                              min={0}
                              max={selectedTable.session.total}
                              value={tableMixedTransfer || ""}
                              onChange={(e) => {
                                const tot = selectedTable.session!.total;
                                const val = Math.min(tot, Math.max(0, Number(e.target.value) || 0));
                                setTableMixedTransfer(val);
                                setTableMixedCash(Math.max(0, tot - val));
                              }}
                              className="w-full bg-transparent text-indigo-400 font-black text-sm outline-none"
                              placeholder="0"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Calculadora de Billetes y Vueltas en Efectivo */}
                  {(checkoutPaymentMethod === "CASH" || checkoutPaymentMethod === "MIXED") && (
                    <div className="bg-[#12141c] border border-gray-800/80 rounded-2xl p-3 space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-wider">
                          {checkoutPaymentMethod === "MIXED"
                            ? `BILLETES EFECTIVO (${formatPrice(tableMixedCash)}):`
                            : "BILLETES ENTREGADOS (AUTO-SUMA):"}
                        </span>
                        <div className="flex items-center gap-2 text-xs">
                          <button
                            type="button"
                            onClick={handleSetExactTableCash}
                            className="text-[#ffb703] font-black hover:underline"
                          >
                            Exacto
                          </button>
                          <button
                            type="button"
                            onClick={handleResetTableBills}
                            className="text-gray-400 hover:text-white font-bold"
                          >
                            Limpiar
                          </button>
                        </div>
                      </div>

                      {/* Botonera de 6 Billetes (3x2) */}
                      <div className="grid grid-cols-3 gap-2">
                        {TABLE_ACTIVE_BILLS.map((bill) => {
                          const conf = TABLE_BILL_CONFIG[bill] || {
                            bg: "bg-[#181a20]",
                            border: "border-gray-700",
                            text: "text-gray-200",
                            dotColor: "bg-gray-400",
                          };

                          return (
                            <button
                              key={bill}
                              type="button"
                              onClick={() => handleAddTableBill(bill)}
                              className={`py-2 px-2.5 rounded-2xl ${conf.bg} border ${conf.border} ${conf.text} font-black text-xs flex items-center justify-between shadow-sm active:scale-95 transition-all`}
                            >
                              <span>{formatPrice(bill)}</span>
                              <span className={`w-2.5 h-2.5 rounded-full ${conf.dotColor} shadow-sm`} />
                            </button>
                          );
                        })}
                      </div>

                      {/* Bandeja de Billetes Seleccionados */}
                      <div className="bg-[#0a0c10] border border-gray-800 rounded-2xl p-2 min-h-[40px] flex flex-wrap items-center gap-1.5">
                        {tableSelectedBills.length === 0 ? (
                          <span className="text-[10px] text-gray-500 italic">
                            Toca los billetes arriba para ingresar el pago...
                          </span>
                        ) : (
                          tableSelectedBills.map((bill, idx) => {
                            const conf = TABLE_BILL_CONFIG[bill] || {
                              badgeBg: "bg-gray-800",
                              badgeColor: "text-gray-200 border-gray-700",
                            };
                            return (
                              <div
                                key={idx}
                                className={`flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[10px] font-black shadow-sm ${conf.badgeBg} ${conf.badgeColor}`}
                              >
                                <span>{formatPrice(bill)}</span>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveTableBillAt(idx)}
                                  className="w-3.5 h-3.5 rounded-full bg-black/40 hover:bg-rose-600 text-white flex items-center justify-center text-[9px] font-bold"
                                  title="Quitar billete"
                                >
                                  ✕
                                </button>
                              </div>
                            );
                          })
                        )}
                      </div>

                      {/* Resumen Financiero: Total Recibido vs Vueltas */}
                      <div className="pt-2 border-t border-gray-800/80 flex justify-between items-center text-xs">
                        <div>
                          <span className="text-[10px] text-gray-400 block font-bold">Total Recibido:</span>
                          <span className="font-bold text-white text-sm">
                            {formatPrice(
                              tableTotalCashReceived ||
                                (checkoutPaymentMethod === "MIXED"
                                  ? tableMixedCash
                                  : selectedTable.session.total)
                            )}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="text-[10px] text-emerald-400 block font-extrabold uppercase tracking-wider">
                            VUELTAS / CAMBIO:
                          </span>
                          <span className="text-xl font-black text-emerald-400">
                            {formatPrice(tableCashChange)}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Botón Principal Gigante de Cobro Verde Esmeralda */}
                  <button
                    type="button"
                    onClick={() =>
                      onCheckoutAndFree(
                        selectedTable.session!.id,
                        selectedTable.tableNumber
                      )
                    }
                    disabled={isActionLoading}
                    className="w-full py-4 bg-emerald-500 hover:bg-emerald-400 active:bg-emerald-600 text-black font-black text-sm uppercase rounded-2xl shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 transition-all active:scale-98"
                  >
                    <CheckCircle2 className="w-5 h-5 text-black" />
                    <span>
                      {isActionLoading
                        ? "Procesando cobro..."
                        : `Cobrar ${formatPrice(selectedTable.session.total)} y Liberar Mesa #${selectedTable.tableNumber}`}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </ModalPortal>
  );
}
