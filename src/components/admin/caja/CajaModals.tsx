"use client";

import { ModalPortal } from "@/components/common/ModalPortal";
import {
  WalletCards,
  DollarSign,
  CheckCircle2,
  Printer,
  Trash2,
  TrendingDown,
  Banknote,
  Download,
  Share2,
  Copy,
  MessageCircle,
  Sparkles,
} from "lucide-react";
import { SmartImage } from "@/components/common/SmartImage";
import { formatPrice, formatDateTime } from "@/lib/formatters";
import { EXPENSE_CATEGORIES } from "@/lib/caja-helpers";
import type {
  CashShiftData,
  ExpenseItem,
  InterShiftSummary,
  LiveShiftData,
} from "./types";

interface CajaModalsProps {
  activeShift: CashShiftData | null;
  liveData: LiveShiftData | null;
  interShiftSummary: InterShiftSummary | null;
  isSubmitting: boolean;
  isExportingTicket: boolean;

  showOpenModal: boolean;
  setShowOpenModal: (v: boolean) => void;
  openInitialCash: number;
  setOpenInitialCash: (v: number) => void;
  openCajeroName: string;
  setOpenCajeroName: (v: string) => void;
  openNotes: string;
  setOpenNotes: (v: string) => void;
  handleOpenShift: () => void;

  showCloseModal: boolean;
  setShowCloseModal: (v: boolean) => void;
  countedCash: number;
  setCountedCash: React.Dispatch<React.SetStateAction<number>>;
  baseLeftForNext: number;
  setBaseLeftForNext: (v: number) => void;
  closeNotes: string;
  setCloseNotes: (v: string) => void;
  liveDiff: number;
  handleCloseShift: () => void;

  showExpenseModal: boolean;
  setShowExpenseModal: (v: boolean) => void;
  expCategory: string;
  setExpCategory: (v: string) => void;
  expDescription: string;
  setExpDescription: (v: string) => void;
  expAmount: number;
  setExpAmount: (v: number) => void;
  expPaymentMethod: "CASH" | "TRANSFER";
  setExpPaymentMethod: (v: "CASH" | "TRANSFER") => void;
  expResponsible: string;
  setExpResponsible: (v: string) => void;
  expReceipt: string;
  setExpReceipt: (v: string) => void;
  handleCreateExpense: () => void;

  printShift: CashShiftData | null;
  setPrintShift: (s: CashShiftData | null) => void;
  getShiftExpenses: (shift: CashShiftData) => ExpenseItem[];
  handleDownloadTicket: (shift: CashShiftData) => void;
  handleShareTicket: (shift: CashShiftData) => void;
  handleWhatsAppShare: (shift: CashShiftData) => void;
  handleCopyTicketText: (shift: CashShiftData) => void;

  showClearHistoryModal: boolean;
  setShowClearHistoryModal: (v: boolean) => void;
  clearStartDate: string;
  setClearStartDate: (v: string) => void;
  clearEndDate: string;
  setClearEndDate: (v: string) => void;
  clearIncludeExpenses: boolean;
  setClearIncludeExpenses: (v: boolean) => void;
  handleConfirmClearHistory: () => void;
}

export function CajaModals({
  activeShift,
  liveData,
  interShiftSummary,
  isSubmitting,
  isExportingTicket,
  showOpenModal,
  setShowOpenModal,
  openInitialCash,
  setOpenInitialCash,
  openCajeroName,
  setOpenCajeroName,
  openNotes,
  setOpenNotes,
  handleOpenShift,
  showCloseModal,
  setShowCloseModal,
  countedCash,
  setCountedCash,
  baseLeftForNext,
  setBaseLeftForNext,
  closeNotes,
  setCloseNotes,
  liveDiff,
  handleCloseShift,
  showExpenseModal,
  setShowExpenseModal,
  expCategory,
  setExpCategory,
  expDescription,
  setExpDescription,
  expAmount,
  setExpAmount,
  expPaymentMethod,
  setExpPaymentMethod,
  expResponsible,
  setExpResponsible,
  expReceipt,
  setExpReceipt,
  handleCreateExpense,
  printShift,
  setPrintShift,
  getShiftExpenses,
  handleDownloadTicket,
  handleShareTicket,
  handleWhatsAppShare,
  handleCopyTicketText,
  showClearHistoryModal,
  setShowClearHistoryModal,
  clearStartDate,
  setClearStartDate,
  clearEndDate,
  setClearEndDate,
  clearIncludeExpenses,
  setClearIncludeExpenses,
  handleConfirmClearHistory,
}: CajaModalsProps) {
  return (
    <ModalPortal>
      {showOpenModal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto overscroll-contain animate-in fade-in"
          onClick={() => setShowOpenModal(false)}
        >
          <div
            className="w-full max-w-md bg-[#14161f] border border-gray-800 rounded-3xl p-5 shadow-2xl space-y-4 max-h-[90dvh] overflow-y-auto overscroll-contain my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-gray-800 pb-3">
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <Banknote className="w-5 h-5 text-amber-400" />
                <span>Apertura de Turno de Caja</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowOpenModal(false)}
                className="w-7 h-7 rounded-full bg-gray-800 hover:bg-gray-700 text-gray-300 font-bold text-xs"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              {/* Cálculo Automático Inter-Turno si hubo base previa o ventas/gastos con caja cerrada */}
              {interShiftSummary && (interShiftSummary.baseLeft > 0 || interShiftSummary.interSalesCash > 0 || interShiftSummary.interExpensesCash > 0) && (
                <div className="bg-gradient-to-br from-amber-500/15 to-orange-500/5 border border-amber-500/30 rounded-2xl p-3.5 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-black text-amber-400 uppercase text-[10px] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      Cálculo de Base Sugerida
                    </span>
                    <button
                      type="button"
                      onClick={() => setOpenInitialCash(interShiftSummary.suggestedInitialCash)}
                      className="text-[10px] font-black text-black bg-amber-400 hover:bg-amber-300 px-2 py-0.5 rounded-lg shadow-sm transition-all"
                    >
                      Usar: {formatPrice(interShiftSummary.suggestedInitialCash)}
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center pt-1 border-t border-amber-500/20 text-[11px]">
                    <div className="bg-black/30 p-1.5 rounded-xl border border-white/5">
                      <span className="text-[9px] text-gray-400 block uppercase font-bold">Base Dejada</span>
                      <span className="font-black text-white">{formatPrice(interShiftSummary.baseLeft)}</span>
                    </div>
                    <div className="bg-black/30 p-1.5 rounded-xl border border-white/5">
                      <span className="text-[9px] text-emerald-400 block uppercase font-bold">+ Ventas Cerrada</span>
                      <span className="font-black text-emerald-400">+{formatPrice(interShiftSummary.interSalesCash)}</span>
                    </div>
                    <div className="bg-black/30 p-1.5 rounded-xl border border-white/5">
                      <span className="text-[9px] text-rose-400 block uppercase font-bold">- Gastos Cerrada</span>
                      <span className="font-black text-rose-400">-{formatPrice(interShiftSummary.interExpensesCash)}</span>
                    </div>
                  </div>
                  <p className="text-[9px] text-gray-400 italic text-center">
                    Fórmula: Base dejada en cierre previo + Ventas en efectivo - Gastos en efectivo con caja cerrada.
                  </p>
                </div>
              )}

              <div>
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider block mb-1">
                  BASE INICIAL EN EFECTIVO (PARA VUELTAS)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 font-black text-amber-400 text-base">$</span>
                  <input
                    type="number"
                    step={10000}
                    value={openInitialCash}
                    onChange={(e) => setOpenInitialCash(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full bg-[#181b24] border border-gray-800 focus:border-amber-500 rounded-xl pl-8 pr-3 py-2.5 text-base font-black text-white outline-none"
                  />
                </div>
              </div>

              {/* Botones de sugerencia rápida de base */}
              <div className="grid grid-cols-4 gap-1.5">
                {[50000, 100000, 150000, 200000].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setOpenInitialCash(val)}
                    className="py-1 px-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-[10px] font-bold text-gray-300 border border-gray-700"
                  >
                    {formatPrice(val)}
                  </button>
                ))}
              </div>

              <div>
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider block mb-1">
                  RESPONSABLE / CAJERO
                </label>
                <input
                  type="text"
                  value={openCajeroName}
                  onChange={(e) => setOpenCajeroName(e.target.value)}
                  className="w-full bg-[#181b24] border border-gray-800 focus:border-amber-500 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none"
                  placeholder="Nombre de cajero"
                />
              </div>

              <div>
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider block mb-1">
                  NOTAS DE APERTURA (OPCIONAL)
                </label>
                <input
                  type="text"
                  value={openNotes}
                  onChange={(e) => setOpenNotes(e.target.value)}
                  className="w-full bg-[#181b24] border border-gray-800 focus:border-amber-500 rounded-xl px-3 py-2 text-xs text-white outline-none"
                  placeholder="Ej: Turno Mañana / Billetes de 10k y 20k"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-gray-800">
              <button
                type="button"
                onClick={() => setShowOpenModal(false)}
                className="px-4 py-2 rounded-xl bg-gray-800 text-xs font-bold text-gray-300 hover:bg-gray-700"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleOpenShift}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-black font-black text-xs shadow-lg active:scale-95 transition-all"
              >
                ✓ Confirmar Apertura
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================================= */}
      {/* MODAL 2: LIQUIDACIÓN Y CIERRE DE TURNO (ARQUEO)                         */}
      {/* ======================================================================= */}
      {showCloseModal && activeShift && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto overscroll-contain animate-in fade-in"
          onClick={() => setShowCloseModal(false)}
        >
          <div
            className="w-full max-w-lg bg-[#14161f] border border-gray-800 rounded-3xl p-5 shadow-2xl space-y-4 max-h-[90dvh] overflow-y-auto overscroll-contain my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-gray-800 pb-3">
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-amber-400" />
                <span>Liquidación & Cierre de Caja</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowCloseModal(false)}
                className="w-7 h-7 rounded-full bg-gray-800 hover:bg-gray-700 text-gray-300 font-bold text-xs"
              >
                ✕
              </button>
            </div>

            {/* Resumen del sistema */}
            <div className="bg-[#181b24] p-3 rounded-2xl border border-gray-800 space-y-1.5 text-xs">
              <div className="flex justify-between text-gray-400">
                <span>Base Inicial:</span>
                <span className="font-bold text-white">{formatPrice(activeShift.initialCash)}</span>
              </div>
              <div className="flex justify-between text-gray-400">
                <span>+ Ventas en Efectivo:</span>
                <span className="font-bold text-emerald-400">{formatPrice(liveData?.salesCash || 0)}</span>
              </div>
              <div className="flex justify-between text-gray-400">
                <span>- Gastos de Caja Menor (Efectivo):</span>
                <span className="font-bold text-rose-400">-{formatPrice(liveData?.expensesCash || 0)}</span>
              </div>
              <div className="pt-1.5 border-t border-gray-700 flex justify-between font-black text-sm">
                <span className="text-amber-400 uppercase">Efectivo Esperado en Caja:</span>
                <span className="text-white">{formatPrice(liveData?.expectedCash || 0)}</span>
              </div>
            </div>

            {/* Conteo Físico Real */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider">
                  DINERO FÍSICO CONTADO EN CAJA
                </label>
                <button
                  type="button"
                  onClick={() => setCountedCash(liveData?.expectedCash || 0)}
                  className="text-amber-400 text-xs font-bold hover:underline"
                >
                  Asignar Esperado
                </button>
              </div>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 font-black text-amber-400 text-base">$</span>
                <input
                  type="number"
                  step={1000}
                  value={countedCash}
                  onChange={(e) => setCountedCash(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full bg-[#181b24] border border-gray-800 focus:border-amber-500 rounded-xl pl-8 pr-3 py-2.5 text-lg font-black text-white outline-none"
                />
              </div>

              {/* Botonera de billetes para facilitar conteo */}
              <div className="grid grid-cols-6 gap-1 pt-1">
                {[100000, 50000, 20000, 10000, 5000, 2000].map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setCountedCash((prev) => prev + b)}
                    className="py-1 px-1 bg-gray-800 hover:bg-gray-700 rounded-lg text-[9px] font-bold text-gray-300 border border-gray-700"
                  >
                    +{formatPrice(b)}
                  </button>
                ))}
              </div>
            </div>

            {/* Indicador en vivo de diferencia / cuadre */}
            <div
              className={`p-3 rounded-2xl border text-xs flex justify-between items-center ${
                liveDiff === 0
                  ? "bg-emerald-950/40 border-emerald-500/40 text-emerald-300"
                  : liveDiff > 0
                  ? "bg-cyan-950/40 border-cyan-500/40 text-cyan-300"
                  : "bg-rose-950/40 border-rose-500/40 text-rose-300"
              }`}
            >
              <div>
                <span className="font-black block uppercase text-[10px]">
                  {liveDiff === 0 ? "CUADRE EXACTO" : liveDiff > 0 ? "SOBRANTE EN CAJA" : "FALTANTE EN CAJA"}
                </span>
                <span className="text-[11px] opacity-80">
                  {liveDiff === 0
                    ? "El efectivo coincide exactamente con las ventas y gastos"
                    : liveDiff > 0
                    ? `Hay un excedente de ${formatPrice(liveDiff)}`
                    : `Faltan ${formatPrice(Math.abs(liveDiff))} para cuadrar la caja`}
                </span>
              </div>
              <span className="text-base font-black">
                {liveDiff === 0 ? "$ 0" : (liveDiff > 0 ? `+${formatPrice(liveDiff)}` : `-${formatPrice(Math.abs(liveDiff))}`)}
              </span>
            </div>

            {/* Destino del Efectivo: Base para siguiente turno vs Efectivo a Retirar */}
            <div className="p-3.5 rounded-2xl bg-gradient-to-br from-[#161a24] to-[#12141c] border border-amber-500/30 space-y-2.5">
              <div className="flex justify-between items-center">
                <label className="text-[10px] font-black text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Banknote className="w-3.5 h-3.5 text-amber-400" />
                  <span>Base que Queda en Caja (Próx. Turno)</span>
                </label>
                <span className="text-[10px] text-gray-400 font-bold">
                  En Caja: {formatPrice(countedCash)}
                </span>
              </div>

              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 font-black text-amber-400 text-sm">$</span>
                <input
                  type="number"
                  step={10000}
                  value={baseLeftForNext}
                  onChange={(e) => setBaseLeftForNext(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full bg-[#181b24] border border-gray-700 focus:border-amber-500 rounded-xl pl-8 pr-3 py-2 text-sm font-black text-white outline-none"
                  placeholder="0"
                />
              </div>

              {/* Botones rápidos de base para el próximo turno */}
              <div className="grid grid-cols-4 gap-1.5">
                <button
                  type="button"
                  onClick={() => setBaseLeftForNext(0)}
                  className={`py-1 px-1.5 rounded-lg text-[9px] font-bold border transition-all ${
                    baseLeftForNext === 0
                      ? "bg-amber-500 text-black border-amber-400 font-black shadow"
                      : "bg-gray-800 text-gray-300 border-gray-700 hover:bg-gray-700"
                  }`}
                >
                  $0 (Retirar Todo)
                </button>
                <button
                  type="button"
                  onClick={() => setBaseLeftForNext(50000)}
                  className={`py-1 px-1.5 rounded-lg text-[9px] font-bold border transition-all ${
                    baseLeftForNext === 50000
                      ? "bg-amber-500 text-black border-amber-400 font-black shadow"
                      : "bg-gray-800 text-gray-300 border-gray-700 hover:bg-gray-700"
                  }`}
                >
                  $50.000
                </button>
                <button
                  type="button"
                  onClick={() => setBaseLeftForNext(100000)}
                  className={`py-1 px-1.5 rounded-lg text-[9px] font-bold border transition-all ${
                    baseLeftForNext === 100000
                      ? "bg-amber-500 text-black border-amber-400 font-black shadow"
                      : "bg-gray-800 text-gray-300 border-gray-700 hover:bg-gray-700"
                  }`}
                >
                  $100.000
                </button>
                <button
                  type="button"
                  onClick={() => setBaseLeftForNext(activeShift.initialCash)}
                  className={`py-1 px-1.5 rounded-lg text-[9px] font-bold border transition-all ${
                    baseLeftForNext === activeShift.initialCash
                      ? "bg-amber-500 text-black border-amber-400 font-black shadow"
                      : "bg-gray-800 text-gray-300 border-gray-700 hover:bg-gray-700"
                  }`}
                  title="Dejar exactamente la misma base inicial de este turno"
                >
                  Base Actual ({formatPrice(activeShift.initialCash)})
                </button>
              </div>

              {/* Cálculo en vivo de Efectivo a Retirar / Consignar */}
              <div className="pt-2 border-t border-gray-800 flex justify-between items-center text-xs">
                <div>
                  <span className="text-[10px] font-black uppercase text-emerald-400 block">
                    💵 Efectivo a Retirar / Consignar:
                  </span>
                  <span className="text-[10px] text-gray-400">
                    {formatPrice(countedCash)} contado - {formatPrice(baseLeftForNext)} base
                  </span>
                </div>
                <span className="text-base font-black text-emerald-300">
                  {formatPrice(Math.max(0, countedCash - baseLeftForNext))}
                </span>
              </div>
            </div>

            <div>
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider block mb-1">
                OBSERVACIONES DE CIERRE / JUSTIFICACIÓN
              </label>
              <textarea
                rows={2}
                value={closeNotes}
                onChange={(e) => setCloseNotes(e.target.value)}
                placeholder="Ej: Turno cerrado sin novedades / Descuadre justificado..."
                className="w-full bg-[#181b24] border border-gray-800 focus:border-amber-500 rounded-xl p-2.5 text-xs text-white outline-none resize-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-gray-800">
              <button
                type="button"
                onClick={() => setShowCloseModal(false)}
                className="px-4 py-2 rounded-xl bg-gray-800 text-xs font-bold text-gray-300 hover:bg-gray-700"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleCloseShift}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-black font-black text-xs shadow-lg active:scale-95 transition-all"
              >
                ✓ Confirmar Cierre y Liquidar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================================= */}
      {/* MODAL 3: REGISTRAR GASTO DE CAJA MENOR                                  */}
      {/* ======================================================================= */}
      {showExpenseModal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto overscroll-contain animate-in fade-in"
          onClick={() => setShowExpenseModal(false)}
        >
          <div
            className="w-full max-w-md bg-[#14161f] border border-gray-800 rounded-3xl p-5 shadow-2xl space-y-4 max-h-[90dvh] overflow-y-auto overscroll-contain my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-gray-800 pb-3">
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <TrendingDown className="w-5 h-5 text-rose-400" />
                <span>Registrar Gasto Operativo</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowExpenseModal(false)}
                className="w-7 h-7 rounded-full bg-gray-800 hover:bg-gray-700 text-gray-300 font-bold text-xs"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider block mb-1">
                  CATEGORÍA DEL GASTO
                </label>
                <div className="grid grid-cols-2 gap-1.5 max-h-36 overflow-y-auto pr-1">
                  {Object.keys(EXPENSE_CATEGORIES).map((k) => {
                    const c = EXPENSE_CATEGORIES[k];
                    return (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setExpCategory(k)}
                        className={`p-2 rounded-xl border text-xs font-bold text-left flex items-center gap-2 transition-all ${
                          expCategory === k
                            ? "bg-amber-500 text-black border-amber-400 font-black shadow-md"
                            : "bg-[#181b24] border-gray-800 text-gray-300 hover:text-white"
                        }`}
                      >
                        <span>{c.icon}</span>
                        <span className="truncate">{c.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider block mb-1">
                  DESCRIPCIÓN DEL GASTO
                </label>
                <input
                  type="text"
                  value={expDescription}
                  onChange={(e) => setExpDescription(e.target.value)}
                  placeholder="Ej: 1 bulto de carbón vegetal / 10 pollos de plaza"
                  className="w-full bg-[#181b24] border border-gray-800 focus:border-amber-500 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider block mb-1">
                    VALOR ($ COP)
                  </label>
                  <input
                    type="number"
                    step={1000}
                    value={expAmount || ""}
                    onChange={(e) => setExpAmount(Math.max(0, Number(e.target.value) || 0))}
                    placeholder="0"
                    className="w-full bg-[#181b24] border border-gray-800 focus:border-amber-500 rounded-xl px-3 py-2 text-sm font-black text-amber-400 outline-none"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider block mb-1">
                    FORMA DE SALIDA
                  </label>
                  <select
                    value={expPaymentMethod}
                    onChange={(e) => setExpPaymentMethod(e.target.value as "CASH" | "TRANSFER")}
                    className="w-full bg-[#181b24] border border-gray-800 focus:border-amber-500 rounded-xl px-2.5 py-2 text-xs font-bold text-white outline-none"
                  >
                    <option value="CASH">💵 Efectivo de Caja</option>
                    <option value="TRANSFER">📱 Transferencia Digital</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider block mb-1">
                    RESPONSABLE
                  </label>
                  <input
                    type="text"
                    value={expResponsible}
                    onChange={(e) => setExpResponsible(e.target.value)}
                    placeholder="Quien solicitó"
                    className="w-full bg-[#181b24] border border-gray-800 focus:border-amber-500 rounded-xl px-3 py-2 text-xs text-white outline-none"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider block mb-1">
                    NRO FACTURA / SOPORTE
                  </label>
                  <input
                    type="text"
                    value={expReceipt}
                    onChange={(e) => setExpReceipt(e.target.value)}
                    placeholder="Opcional"
                    className="w-full bg-[#181b24] border border-gray-800 focus:border-amber-500 rounded-xl px-3 py-2 text-xs text-white outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-gray-800">
              <button
                type="button"
                onClick={() => setShowExpenseModal(false)}
                className="px-4 py-2 rounded-xl bg-gray-800 text-xs font-bold text-gray-300 hover:bg-gray-700"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleCreateExpense}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 text-white font-black text-xs shadow-lg active:scale-95 transition-all"
              >
                ✓ Guardar Gasto
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================================= */}
      {/* MODAL 4: TIRILLA DE CIERRE Y LIQUIDACIÓN (OPCIÓN 1: FACTURA POS PREMIUM) */}
      {/* ======================================================================= */}
      {printShift &&
        (() => {
          const shiftExpenses = getShiftExpenses(printShift);
          const diffVal = printShift.difference || 0;
          const withdrawnVal =
            printShift.withdrawnCash !== null && printShift.withdrawnCash !== undefined
              ? printShift.withdrawnCash
              : Math.max(0, (printShift.actualCash || 0) - (printShift.baseLeftForNext || 0));

          return (
            <div
              className="fixed inset-0 z-[9999] bg-black/85 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto overscroll-contain animate-in fade-in"
              onClick={() => setPrintShift(null)}
            >
                <div
                  className="w-full max-w-md bg-white text-gray-900 rounded-3xl p-4 sm:p-6 shadow-2xl space-y-3.5 text-xs max-h-[90dvh] sm:max-h-[92vh] overflow-y-auto overscroll-contain my-auto"
                  onClick={(e) => e.stopPropagation()}
                >
              {/* Cabecera Tipo Factura POS Premium */}
              <div className="text-center pb-2 border-b border-gray-200 space-y-1">
                <SmartImage
                  src="/logo-pio-pio.png"
                  alt="Pío Pío"
                  width={48}
                  height={48}
                  className="w-12 h-12 mx-auto rounded-2xl shadow-sm mb-1.5 object-cover"
                />
                <h2 className="font-black text-sm uppercase tracking-wider text-gray-900">
                  PÍO PÍO ASADERO & RESTAURANTE
                </h2>
                <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">
                  Comprobante Oficial de Cierre y Liquidación de Caja
                </p>

                {/* Caja de Datos del Turno */}
                <div className="mt-2 text-left bg-gray-50 border border-gray-200 rounded-xl p-2.5 text-[11px] space-y-1">
                  <div className="flex justify-between">
                    <span className="text-gray-500 font-medium">Apertura:</span>
                    <span className="font-bold text-gray-800">
                      {formatDateTime(printShift.openedAt)} ({printShift.openedBy})
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500 font-medium">Cierre:</span>
                    <span className="font-bold text-gray-800">
                      {printShift.closedAt ? formatDateTime(printShift.closedAt) : formatDateTime(new Date())}
                    </span>
                  </div>
                  <div className="flex justify-between items-center pt-0.5 border-t border-gray-200">
                    <span className="text-gray-500 font-medium">Liquidado por:</span>
                    <span className="font-black text-amber-700 uppercase bg-amber-100 px-2 py-0.5 rounded-lg text-[10px]">
                      {printShift.closedBy || printShift.openedBy || "Administrador"}
                    </span>
                  </div>
                </div>
              </div>

              {/* BLOQUE 1: RESUMEN DE VENTAS E INGRESOS (AMBAR / DORADO) */}
              <div className="bg-amber-50/60 border border-amber-300/70 rounded-2xl p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
                    <DollarSign className="w-3.5 h-3.5 text-amber-600" />
                    <span>1. Resumen de Ingresos y Ventas</span>
                  </span>
                </div>

                <div className="space-y-1 text-[11px]">
                  <div className="flex justify-between text-gray-600">
                    <span>Base Inicial en Caja:</span>
                    <span className="font-bold text-gray-900">{formatPrice(printShift.initialCash)}</span>
                  </div>
                  <div className="flex justify-between text-gray-600">
                    <span>Ventas en Efectivo:</span>
                    <span className="font-bold text-emerald-700">+{formatPrice(printShift.totalSalesCash)}</span>
                  </div>
                  <div className="flex justify-between text-gray-600">
                    <span>Ventas Nequi / Transf.:</span>
                    <span className="font-bold text-blue-700">+{formatPrice(printShift.totalSalesDigital)}</span>
                  </div>
                  <div className="flex justify-between text-gray-600">
                    <span>Ventas Datáfono (Tarjeta):</span>
                    <span className="font-bold text-purple-700">+{formatPrice(printShift.totalSalesCard)}</span>
                  </div>
                </div>

                {/* Cintillo de Total Ventas Recaudadas */}
                <div className="flex justify-between items-center bg-amber-100/90 border border-amber-400/60 rounded-xl px-2.5 py-1.5 text-xs font-black text-amber-950">
                  <span>VENTAS TOTALES DEL TURNO:</span>
                  <span className="text-sm font-black text-amber-800">{formatPrice(printShift.totalSales)}</span>
                </div>
              </div>

              {/* BLOQUE 2: DETALLE DE GASTOS OPERATIVOS (ROJO SUAVE) */}
              <div className="bg-rose-50/60 border border-rose-300/70 rounded-2xl p-3 space-y-2">
                <div className="flex justify-between items-center font-black">
                  <span className="text-[10px] uppercase tracking-wider text-rose-900 flex items-center gap-1.5">
                    <TrendingDown className="w-3.5 h-3.5 text-rose-600" />
                    <span>2. Gastos Operativos ({shiftExpenses.length})</span>
                  </span>
                  <span className="text-rose-700 font-black text-xs">
                    -{formatPrice(printShift.totalExpenses)}
                  </span>
                </div>

                {/* Lista de Gastos Individuales */}
                {shiftExpenses.length > 0 ? (
                  <div className="space-y-1.5 bg-white p-2.5 rounded-xl border border-rose-200/80 max-h-40 overflow-y-auto">
                    {shiftExpenses.map((exp, idx) => {
                      const catInfo = EXPENSE_CATEGORIES[exp.category];
                      return (
                        <div
                          key={exp.id || idx}
                          className="border-b border-gray-100 last:border-b-0 pb-1.5 last:pb-0 text-[11px] space-y-0.5"
                        >
                          <div className="flex justify-between items-start gap-2">
                            <span className="font-bold text-gray-900 leading-tight">
                              {idx + 1}. {exp.description}
                            </span>
                            <span className="font-black text-rose-600 whitespace-nowrap">
                              -{formatPrice(exp.amount)}
                            </span>
                          </div>
                          <div className="flex flex-wrap justify-between text-[10px] text-gray-500 gap-x-2">
                            <span>
                              {catInfo?.label || exp.category} •{" "}
                              {exp.paymentMethod === "CASH" ? "💵 Efectivo" : "📱 Digital"}
                            </span>
                            {exp.responsible && (
                              <span className="italic">Resp: {exp.responsible}</span>
                            )}
                          </div>
                          {exp.receiptNumber && (
                            <span className="text-[9px] text-gray-400 block">
                              Soporte: #{exp.receiptNumber}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-[10px] text-gray-500 italic bg-white p-2 rounded-xl text-center border border-gray-200">
                    Sin egresos registrados en este turno ($0).
                  </div>
                )}

                {/* Subtotales de Gastos */}
                <div className="flex justify-between items-center text-[10px] text-gray-600 pt-0.5 font-semibold">
                  <span>Efectivo: -{formatPrice(printShift.totalExpensesCash)}</span>
                  <span>Digital: -{formatPrice(printShift.totalExpensesDigital)}</span>
                </div>
              </div>

              {/* BLOQUE 3: ARQUEO DE CAJA FÍSICA & CONCILIACIÓN */}
              <div className="bg-slate-50 border border-slate-300 rounded-2xl p-3 space-y-2.5">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                  <Banknote className="w-3.5 h-3.5 text-slate-600" />
                  <span>3. Arqueo de Caja Física & Conciliación</span>
                </span>

                {/* Cajas Comparativas */}
                <div className="grid grid-cols-2 gap-2 text-center">
                  <div className="bg-white border border-gray-200 rounded-xl p-2">
                    <span className="text-[9px] font-bold text-gray-500 uppercase block">Efectivo Esperado</span>
                    <span className="text-xs sm:text-sm font-black text-gray-900">
                      {formatPrice(printShift.expectedCash || 0)}
                    </span>
                  </div>
                  <div className="bg-white border border-gray-200 rounded-xl p-2">
                    <span className="text-[9px] font-bold text-gray-500 uppercase block">Efectivo Contado</span>
                    <span className="text-xs sm:text-sm font-black text-gray-900">
                      {formatPrice(printShift.actualCash || 0)}
                    </span>
                  </div>
                </div>

                {/* Badge de Estado de Cuadre */}
                <div
                  className={`text-center py-1.5 px-2.5 rounded-xl text-[11px] font-black border ${
                    diffVal === 0
                      ? "bg-emerald-100 border-emerald-300 text-emerald-800"
                      : diffVal > 0
                      ? "bg-blue-100 border-blue-300 text-blue-800"
                      : "bg-rose-100 border-rose-300 text-rose-800"
                  }`}
                >
                  {diffVal === 0
                    ? "✓ CUADRE EXACTO ($ 0)"
                    : diffVal > 0
                    ? `▲ SOBRANTE DE DINERO (+${formatPrice(diffVal)})`
                    : `▼ FALTANTE EN CAJA (-${formatPrice(Math.abs(diffVal))})`}
                </div>

                {/* Destino del Dinero: Base y Retiro */}
                <div className="space-y-1 text-[11px] pt-1 border-t border-gray-200">
                  <div className="flex justify-between text-gray-700">
                    <span>Base que queda en Caja (Próx. Turno):</span>
                    <span className="font-black text-amber-700">{formatPrice(printShift.baseLeftForNext || 0)}</span>
                  </div>
                  <div className="flex justify-between items-center text-xs text-emerald-800 font-bold bg-emerald-50 p-2 rounded-xl border border-emerald-200">
                    <span className="flex items-center gap-1 font-black">
                      <WalletCards className="w-3.5 h-3.5 text-emerald-600" />
                      <span>💵 Efectivo a Retirar / Consignar:</span>
                    </span>
                    <span className="font-black text-sm text-emerald-900">{formatPrice(withdrawnVal)}</span>
                  </div>
                </div>
              </div>

              {/* BLOQUE 4: UTILIDAD NETA DEL TURNO */}
              <div className="bg-emerald-500/10 border border-emerald-500/40 rounded-2xl p-3 flex justify-between items-center">
                <div>
                  <span className="text-[9px] font-black uppercase text-emerald-800 block">
                    Utilidad Neta del Turno (Ventas - Gastos)
                  </span>
                  <span className="text-xl font-black text-emerald-900">{formatPrice(printShift.netProfit)}</span>
                </div>
                <span className="p-2 rounded-xl bg-emerald-500/20 text-emerald-800 font-black text-xs">
                  ✓ Balance
                </span>
              </div>

              {/* Observaciones si las hay */}
              {printShift.notes && (
                <div className="text-[10px] text-gray-700 bg-gray-50 p-2.5 rounded-xl border border-gray-200">
                  <strong className="block text-gray-900 mb-0.5">Observaciones de Cierre:</strong>
                  <span>{printShift.notes}</span>
                </div>
              )}

              <div className="text-center text-[9px] text-gray-400">
                Documento generado por Sistema Pío Pío POS • Auditoría #{printShift.id.slice(0, 12)}
              </div>

              {/* BOTONERA DE ACCIONES: DESCARGAR (HD), COMPARTIR, WHATSAPP E IMPRIMIR */}
              <div className="space-y-2 pt-1 border-t border-gray-200">
                <div className="grid grid-cols-2 gap-2">
                  {/* Botón Descargar Imagen HD (PNG) */}
                  <button
                    type="button"
                    disabled={isExportingTicket}
                    onClick={() => handleDownloadTicket(printShift)}
                    className="py-2.5 px-3 rounded-xl bg-gray-900 hover:bg-black text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-all disabled:opacity-50"
                    title="Descargar comprobante en imagen de alta resolución"
                  >
                    <Download className="w-3.5 h-3.5 text-amber-400" />
                    <span>{isExportingTicket ? "Generando..." : "Descargar (PNG)"}</span>
                  </button>

                  {/* Botón Compartir Recibo Gráfico */}
                  <button
                    type="button"
                    disabled={isExportingTicket}
                    onClick={() => handleShareTicket(printShift)}
                    className="py-2.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-all disabled:opacity-50"
                    title="Compartir comprobante por cualquier aplicación"
                  >
                    <Share2 className="w-3.5 h-3.5 text-white" />
                    <span>Compartir</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {/* Botón WhatsApp */}
                  <button
                    type="button"
                    onClick={() => handleWhatsAppShare(printShift)}
                    className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition-all"
                    title="Enviar resumen contable por WhatsApp"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-white" />
                    <span>WhatsApp</span>
                  </button>

                  {/* Botón Imprimir / Guardar como PDF */}
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="py-2.5 px-3 rounded-xl bg-gray-200 hover:bg-gray-300 text-gray-900 font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-all"
                    title="Imprimir en impresora térmica o guardar como PDF"
                  >
                    <Printer className="w-3.5 h-3.5 text-gray-800" />
                    <span>Imprimir / PDF</span>
                  </button>
                </div>

                {/* Acciones Secundarias: Copiar Texto y Cerrar */}
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleCopyTicketText(printShift)}
                    className="flex-1 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-600 font-semibold text-[11px] flex items-center justify-center gap-1 transition-all"
                  >
                    <Copy className="w-3 h-3 text-gray-500" />
                    <span>Copiar Texto</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPrintShift(null)}
                    className="flex-1 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-600 font-semibold text-[11px] transition-all"
                  >
                    ✕ Cerrar
                  </button>
                </div>
              </div>
            </div>
          </div>
          );
        })()}

      {/* MODAL 5: CONFIRMACIÓN PREVIA PARA LIMPIEZA DE HISTORIAL */}
      {showClearHistoryModal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto overscroll-contain animate-in fade-in"
          onClick={() => setShowClearHistoryModal(false)}
        >
          <div
            className="w-full max-w-md bg-[#14161f] border border-gray-800 rounded-3xl p-5 shadow-2xl space-y-4 max-h-[90dvh] overflow-y-auto overscroll-contain my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-gray-800 pb-3">
              <h3 className="text-sm font-black text-rose-400 flex items-center gap-2">
                <Trash2 className="w-4 h-4" />
                <span>Limpieza de Historial / Pruebas</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowClearHistoryModal(false)}
                className="w-7 h-7 rounded-full bg-gray-800 hover:bg-gray-700 text-gray-300 font-bold text-xs"
              >
                ✕
              </button>
            </div>

            <div className="p-3 rounded-2xl bg-rose-950/20 border border-rose-800/30 text-rose-300 text-xs leading-relaxed space-y-1">
              <p className="font-bold">⚠️ Atención: Acción destructiva</p>
              <p className="text-[11px] text-rose-200/80">
                Esta acción eliminará de forma irreversible las ventas y cuentas del período seleccionado. Se requiere autorización obligatoria con PIN de Administrador.
              </p>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider block mb-1">
                    FECHA INICIAL
                  </label>
                  <input
                    type="date"
                    value={clearStartDate}
                    onChange={(e) => setClearStartDate(e.target.value)}
                    className="w-full bg-[#181b24] border border-gray-800 focus:border-rose-500 rounded-xl px-3 py-2 text-xs font-mono text-white outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider block mb-1">
                    FECHA FINAL
                  </label>
                  <input
                    type="date"
                    value={clearEndDate}
                    onChange={(e) => setClearEndDate(e.target.value)}
                    className="w-full bg-[#181b24] border border-gray-800 focus:border-rose-500 rounded-xl px-3 py-2 text-xs font-mono text-white outline-none"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#181b24] border border-gray-800 cursor-pointer text-xs text-gray-300">
                <input
                  type="checkbox"
                  checked={clearIncludeExpenses}
                  onChange={(e) => setClearIncludeExpenses(e.target.checked)}
                  className="rounded border-gray-700 text-rose-500 focus:ring-rose-500 w-4 h-4 bg-gray-900"
                />
                <span>Eliminar también los egresos / gastos de este período</span>
              </label>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowClearHistoryModal(false)}
                className="flex-1 py-2.5 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-300 font-bold text-xs"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmClearHistory}
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-700 hover:from-rose-700 hover:to-red-800 text-white font-black text-xs shadow-lg shadow-rose-600/20"
              >
                Continuar a Autorización
              </button>
            </div>
          </div>
        </div>
      )}
    </ModalPortal>
  );
}
