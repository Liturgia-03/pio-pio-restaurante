"use client";

import {
  DollarSign,
  PlusCircle,
  Printer,
  TrendingUp,
  TrendingDown,
  CreditCard,
  Smartphone,
  Banknote,
  Receipt,
  ShoppingBag,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { formatPrice, formatTime, formatDate } from "@/lib/formatters";
import { EXPENSE_CATEGORIES } from "@/lib/caja-helpers";
import type {
  CashShiftData,
  ExpenseItem,
  InterShiftSummary,
  LiveShiftData,
  LiveShiftSession,
} from "./types";

interface CajaShiftTabProps {
  activeShift: CashShiftData | null;
  liveData: LiveShiftData | null;
  recentClosedShifts: CashShiftData[];
  interShiftSummary: InterShiftSummary | null;
  onOpenShiftModal: () => void;
  onOpenExpenseModal: () => void;
  onSelectPrintShift: (shift: CashShiftData) => void;
  onRequestReopenShift: (shift: CashShiftData) => void;
}

export function CajaShiftTab({
  activeShift,
  liveData,
  recentClosedShifts,
  interShiftSummary,
  onOpenShiftModal,
  onOpenExpenseModal,
  onSelectPrintShift,
  onRequestReopenShift,
}: CajaShiftTabProps) {
  return (
        <div className="p-4 sm:p-6 space-y-5 overflow-y-auto">
          {!activeShift ? (
            /* Estado cuando la caja está cerrada */
            <div className="py-16 flex flex-col items-center justify-center text-center space-y-4 max-w-md mx-auto">
              <div className="w-16 h-16 rounded-3xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                <Banknote className="w-8 h-8 stroke-[2]" />
              </div>
              <div className="space-y-1">
                <h2 className="text-base font-black text-white">
                  Caja Cerrada en este Momento
                </h2>
                <p className="text-xs text-gray-400 leading-relaxed">
                  Para registrar ventas con control de arqueo, gastos de caja menor y liquidar el día, inicia un nuevo turno ingresando la base inicial en efectivo.
                </p>
              </div>

              {/* Tarjeta de Dinero Disponible Inter-Turno */}
              {interShiftSummary && (interShiftSummary.baseLeft > 0 || interShiftSummary.interSalesCash > 0 || interShiftSummary.interExpensesCash > 0) && (
                <div className="w-full bg-[#161a24] border border-amber-500/30 rounded-2xl p-3.5 space-y-2 text-left shadow-lg">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-black text-amber-400 uppercase text-[10px] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      <span>Efectivo Acumulado en Caja</span>
                    </span>
                    <span className="font-black text-amber-300 text-xs">
                      {formatPrice(interShiftSummary.suggestedInitialCash)}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 text-center text-[10px] border-t border-gray-800 pt-2">
                    <div className="bg-[#1a1e27] p-1.5 rounded-lg">
                      <span className="text-gray-400 block text-[9px]">Base Dejada</span>
                      <span className="font-bold text-white">{formatPrice(interShiftSummary.baseLeft)}</span>
                    </div>
                    <div className="bg-[#1a1e27] p-1.5 rounded-lg">
                      <span className="text-emerald-400 block text-[9px]">+ Ventas</span>
                      <span className="font-bold text-emerald-400">+{formatPrice(interShiftSummary.interSalesCash)}</span>
                    </div>
                    <div className="bg-[#1a1e27] p-1.5 rounded-lg">
                      <span className="text-rose-400 block text-[9px]">- Gastos</span>
                      <span className="font-bold text-rose-400">-{formatPrice(interShiftSummary.interExpensesCash)}</span>
                    </div>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={onOpenShiftModal}
                className="py-3 px-6 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black font-black text-xs shadow-xl active:scale-95 transition-all flex items-center gap-2"
              >
                <Banknote className="w-4 h-4 stroke-[2.5]" />
                <span>Iniciar Apertura de Turno</span>
              </button>
            </div>
          ) : (
            /* Estado cuando la caja está abierta */
            <>
              {/* Cintillo Compacto: Venta Total Consolidada del Turno (Todos los Métodos de Pago) */}
              <div className="bg-gradient-to-r from-amber-500/15 via-[#181b24] to-emerald-500/10 border border-amber-500/30 rounded-2xl p-2.5 sm:px-4 sm:py-2.5 flex items-center justify-between shadow-md">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400 flex-shrink-0">
                    <DollarSign className="w-4 h-4 stroke-[2.5]" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] sm:text-xs font-black text-amber-300 uppercase tracking-wider block truncate">
                      Venta Total del Turno <span className="text-gray-400 font-normal lowercase hidden sm:inline">(todos los métodos)</span>
                    </span>
                    <span className="text-[9px] sm:text-[10px] text-gray-400 truncate block">
                      {liveData?.salesCount || 0} pedidos cobrados en este turno
                    </span>
                  </div>
                </div>
                <div className="text-right flex-shrink-0 pl-2">
                  <span className="text-base sm:text-xl font-black text-white tracking-tight">
                    {formatPrice(liveData?.totalSales || 0)}
                  </span>
                </div>
              </div>

              {/* Tarjetas KPI de Arqueo en Vivo: Cuadrícula compacta 2x2 en móvil y 4 cols en escritorio */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
                {/* 1. Efectivo en Caja Esperado */}
                <div className="bg-[#161a24] border border-amber-500/40 p-2.5 sm:p-4 rounded-2xl sm:rounded-3xl flex flex-col justify-between shadow-lg">
                  <div>
                    <div className="flex justify-between items-center mb-1 sm:mb-1.5">
                      <span className="text-[9px] sm:text-[10px] font-black text-amber-400 uppercase tracking-wider block truncate">
                        <span className="hidden sm:inline">EFECTIVO EN CAJA ESPERADO</span>
                        <span className="sm:hidden">EN CAJA ESPERADO</span>
                      </span>
                      <span className="p-1 sm:p-1.5 rounded-lg sm:rounded-xl bg-amber-500/20 text-amber-300 flex-shrink-0">
                        <Banknote className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      </span>
                    </div>
                    <div className="text-base sm:text-2xl font-black text-white truncate">
                      {formatPrice(liveData?.expectedCash || 0)}
                    </div>
                  </div>
                  <div className="text-[9px] sm:text-[10px] text-gray-400 pt-1.5 sm:pt-2 mt-1 sm:mt-2 border-t border-gray-800 space-y-0.5">
                    <div className="flex justify-between items-center">
                      <span className="truncate">Base:</span>
                      <span className="text-gray-200 font-bold ml-1">{formatPrice(activeShift.initialCash)}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="truncate">+Ventas:</span>
                      <span className="text-emerald-400 font-bold ml-1">{formatPrice(liveData?.salesCash || 0)}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="truncate">-Gastos:</span>
                      <span className="text-rose-400 font-bold ml-1">{formatPrice(liveData?.expensesCash || 0)}</span>
                    </div>
                  </div>
                </div>

                {/* 2. Ventas Digitales (Nequi / Daviplata) */}
                <div className="bg-[#171626] border border-indigo-500/30 p-2.5 sm:p-4 rounded-2xl sm:rounded-3xl flex flex-col justify-between shadow-lg">
                  <div>
                    <div className="flex justify-between items-center mb-1 sm:mb-1.5">
                      <span className="text-[9px] sm:text-[10px] font-black text-indigo-300 uppercase tracking-wider block truncate">
                        <span className="hidden sm:inline">VENTAS DIGITALES (NEQUI)</span>
                        <span className="sm:hidden">DIGITAL / NEQUI</span>
                      </span>
                      <span className="p-1 sm:p-1.5 rounded-lg sm:rounded-xl bg-indigo-500/20 text-indigo-300 flex-shrink-0">
                        <Smartphone className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      </span>
                    </div>
                    <div className="text-base sm:text-2xl font-black text-indigo-200 truncate">
                      {formatPrice(liveData?.salesDigital || 0)}
                    </div>
                  </div>
                  <div className="text-[9px] sm:text-[10px] text-gray-400 pt-1.5 sm:pt-2 mt-1 sm:mt-2 border-t border-gray-800 space-y-0.5">
                    <div className="flex justify-between items-center">
                      <span className="truncate">Canal:</span>
                      <span className="text-indigo-300 font-bold ml-1">Transferencias</span>
                    </div>
                    <div className="text-[8px] sm:text-[9px] text-gray-500 pt-0.5 truncate">
                      Acreditaciones bancarias
                    </div>
                  </div>
                </div>

                {/* 3. Ventas Datáfono / Tarjeta */}
                <div className="bg-[#121c29] border border-sky-500/30 p-2.5 sm:p-4 rounded-2xl sm:rounded-3xl flex flex-col justify-between shadow-lg">
                  <div>
                    <div className="flex justify-between items-center mb-1 sm:mb-1.5">
                      <span className="text-[9px] sm:text-[10px] font-black text-sky-300 uppercase tracking-wider block truncate">
                        <span className="hidden sm:inline">VENTAS TARJETA (DATÁFONO)</span>
                        <span className="sm:hidden">DATÁFONO</span>
                      </span>
                      <span className="p-1 sm:p-1.5 rounded-lg sm:rounded-xl bg-sky-500/20 text-sky-300 flex-shrink-0">
                        <CreditCard className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      </span>
                    </div>
                    <div className="text-base sm:text-2xl font-black text-sky-200 truncate">
                      {formatPrice(liveData?.salesCard || 0)}
                    </div>
                  </div>
                  <div className="text-[9px] sm:text-[10px] text-gray-400 pt-1.5 sm:pt-2 mt-1 sm:mt-2 border-t border-gray-800 space-y-0.5">
                    <div className="flex justify-between items-center">
                      <span className="truncate">Vouchers:</span>
                      <span className="text-sky-300 font-bold ml-1">Datáfono físico</span>
                    </div>
                    <div className="text-[8px] sm:text-[9px] text-gray-500 pt-0.5 truncate">
                      Tarjetas débito / crédito
                    </div>
                  </div>
                </div>

                {/* 4. Utilidad Neta del Turno */}
                <div className="bg-[#131d1a] border border-emerald-500/30 p-2.5 sm:p-4 rounded-2xl sm:rounded-3xl flex flex-col justify-between shadow-lg">
                  <div>
                    <div className="flex justify-between items-center mb-1 sm:mb-1.5">
                      <span className="text-[9px] sm:text-[10px] font-black text-emerald-400 uppercase tracking-wider block truncate">
                        <span className="hidden sm:inline">UTILIDAD NETA DEL TURNO</span>
                        <span className="sm:hidden">UTILIDAD NETA</span>
                      </span>
                      <span className="p-1 sm:p-1.5 rounded-lg sm:rounded-xl bg-emerald-500/20 text-emerald-300 flex-shrink-0">
                        <TrendingUp className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      </span>
                    </div>
                    <div className="text-base sm:text-2xl font-black text-emerald-300 truncate">
                      {formatPrice(liveData?.netProfit || 0)}
                    </div>
                  </div>
                  <div className="text-[9px] sm:text-[10px] text-gray-400 pt-1.5 sm:pt-2 mt-1 sm:mt-2 border-t border-gray-800 space-y-0.5">
                    <div className="flex justify-between items-center">
                      <span className="truncate">Ventas:</span>
                      <span className="text-white font-bold ml-1">{formatPrice(liveData?.totalSales || 0)}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="truncate">Gastos:</span>
                      <span className="text-rose-400 font-bold ml-1">{formatPrice(liveData?.totalExpenses || 0)}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Paneles Divididos: Ventas del Turno vs Gastos del Turno */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Listado de Ventas del Turno */}
                <div className="bg-[#14161f] border border-gray-800 rounded-2xl p-4 space-y-3 flex flex-col justify-between">
                  <div className="flex justify-between items-center border-b border-gray-800 pb-2.5">
                    <div>
                      <h3 className="text-xs font-black text-white flex items-center gap-1.5">
                        <ShoppingBag className="w-4 h-4 text-amber-400" />
                        <span>Ventas del Turno ({liveData?.salesCount || 0})</span>
                      </h3>
                      <p className="text-[10px] text-gray-400">
                        Mesas: {formatPrice(liveData?.salesMesas || 0)} • Barra: {formatPrice(liveData?.salesBarra || 0)}
                      </p>
                    </div>
                    <span className="text-xs font-black text-amber-400">
                      {formatPrice(liveData?.totalSales || 0)}
                    </span>
                  </div>

                  <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                    {liveData?.recentSessions?.length === 0 ? (
                      <p className="text-[11px] text-gray-500 py-6 text-center italic">
                        No hay ventas cerradas todavía en este turno.
                      </p>
                    ) : (
                      liveData?.recentSessions?.map((s: LiveShiftSession) => (
                        <div
                          key={s.id}
                          className="bg-[#1a1e27] p-2.5 rounded-xl border border-gray-800 flex justify-between items-center text-xs"
                        >
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-mono font-black text-amber-400 text-[11px] shrink-0">
                                {s.tableNumber}
                              </span>
                              <span className="text-[10px] text-gray-400">
                                {formatTime(s.closedAt)}
                              </span>
                            </div>
                            <p className="text-[10px] text-gray-400 line-clamp-1 truncate">
                              {s.closedBy || "Caja"}
                            </p>
                          </div>
                          <div className="text-right shrink-0 ml-2">
                            <span className="text-xs font-black text-white block whitespace-nowrap">
                              {formatPrice(s.total)}
                            </span>
                            <span className="text-[9px] text-gray-500">
                              {s.items?.length || 0} ítems
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Listado de Gastos del Turno */}
                <div className="bg-[#14161f] border border-gray-800 rounded-2xl p-4 space-y-3 flex flex-col justify-between">
                  <div className="flex justify-between items-center border-b border-gray-800 pb-2.5">
                    <div>
                      <h3 className="text-xs font-black text-white flex items-center gap-1.5">
                        <TrendingDown className="w-4 h-4 text-rose-400" />
                        <span>Gastos de este Turno ({liveData?.expensesCount || 0})</span>
                      </h3>
                      <p className="text-[10px] text-gray-400">
                        Efectivo: {formatPrice(liveData?.expensesCash || 0)} • Digital: {formatPrice(liveData?.expensesDigital || 0)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onOpenExpenseModal}
                      className="px-2.5 py-1 rounded-lg bg-rose-950/60 hover:bg-rose-900/60 text-rose-300 font-bold text-[10px] border border-rose-800/60 flex items-center gap-1"
                    >
                      <PlusCircle className="w-3 h-3" />
                      <span>+ Gasto</span>
                    </button>
                  </div>

                  <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                    {liveData?.recentExpenses?.length === 0 ? (
                      <p className="text-[11px] text-gray-500 py-6 text-center italic">
                        No se han registrado salidas de dinero en este turno.
                      </p>
                    ) : (
                      liveData?.recentExpenses?.map((e: ExpenseItem) => {
                        const cat = EXPENSE_CATEGORIES[e.category] || { label: e.category, icon: "🏷️", color: "text-gray-400" };
                        return (
                          <div
                            key={e.id}
                            className="bg-[#1a1e27] p-2.5 rounded-xl border border-gray-800 flex justify-between items-center text-xs"
                          >
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="text-[11px] shrink-0">{cat.icon}</span>
                                <span className="font-bold text-gray-200 text-xs truncate">
                                  {e.description}
                                </span>
                              </div>
                              <p className="text-[10px] text-gray-400 truncate">
                                {cat.label} • {e.paymentMethod === "CASH" ? "💵 Efectivo" : "📱 Digital"} • Por: {e.responsible || "Caja"}
                              </p>
                            </div>
                            <div className="text-right shrink-0 ml-2">
                              <span className="text-xs font-black text-rose-400 block whitespace-nowrap">
                                -{formatPrice(e.amount)}
                              </span>
                              <span className="text-[9px] text-gray-500">
                                {formatTime(e.date)}
                              </span>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Historial de Turnos Liquidados Recientes */}
          <div className="bg-[#14161f] border border-gray-800 rounded-2xl p-4 space-y-3">
            <h3 className="text-xs font-black text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
              <Receipt className="w-4 h-4 text-amber-400" />
              <span>ÚLTIMOS TURNOS DE CAJA LIQUIDADOS</span>
            </h3>

            {recentClosedShifts.length === 0 ? (
              <p className="text-xs text-gray-500 italic">No hay turnos cerrados registrados previamente.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {recentClosedShifts.map((s) => {
                  const diff = s.difference || 0;
                  return (
                    <div
                      key={s.id}
                      className="bg-[#181b24] border border-gray-800 rounded-xl p-3 space-y-2 flex flex-col justify-between"
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <span className="text-[11px] font-black text-white block">
                            {formatDate(s.openedAt)}
                          </span>
                          <span className="text-[10px] text-gray-400">
                            {formatTime(s.openedAt)} a {s.closedAt ? formatTime(s.closedAt) : "—"}
                          </span>
                        </div>
                        {diff === 0 ? (
                          <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                            CUADRE EXACTO
                          </span>
                        ) : diff > 0 ? (
                          <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
                            +{formatPrice(diff)} SOBRANTE
                          </span>
                        ) : (
                          <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-400 border border-rose-500/30">
                            -{formatPrice(Math.abs(diff))} FALTANTE
                          </span>
                        )}
                      </div>

                      <div className="text-[10px] text-gray-400 space-y-0.5 border-t border-gray-800 pt-1.5">
                        <div className="flex justify-between">
                          <span>Ventas Totales:</span>
                          <span className="font-bold text-white">{formatPrice(s.totalSales)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Gastos Totales:</span>
                          <span className="font-bold text-rose-400">{formatPrice(s.totalExpenses)}</span>
                        </div>
                        <div className="flex justify-between font-black text-emerald-400">
                          <span>Utilidad:</span>
                          <span>{formatPrice(s.netProfit)}</span>
                        </div>
                        <div className="flex justify-between text-gray-400 border-t border-gray-800/60 pt-0.5 text-[9px]">
                          <span>Base Dejada: <strong className="text-amber-400">{formatPrice(s.baseLeftForNext || 0)}</strong></span>
                          <span>Retirado: <strong className="text-emerald-300">{formatPrice(s.withdrawnCash ?? Math.max(0, (s.actualCash || 0) - (s.baseLeftForNext || 0)))}</strong></span>
                        </div>
                      </div>

                      <div className="flex gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => onSelectPrintShift(s)}
                          className="flex-1 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white text-[10px] font-bold flex items-center justify-center gap-1.5 transition-all"
                        >
                          <Printer className="w-3 h-3" />
                          <span>Tirilla</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onRequestReopenShift(s)}
                          title="Reabrir este turno si fue liquidado por error"
                          className="px-2.5 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 font-bold text-[10px] flex items-center justify-center gap-1 transition-all border border-amber-500/20"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Reabrir</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
  );
}
