"use client";

import {
  PlusCircle,
  Calendar,
  RefreshCw,
  Trash2,
  TrendingDown,
} from "lucide-react";
import { formatPrice, formatTime, formatDate } from "@/lib/formatters";
import { EXPENSE_CATEGORIES } from "@/lib/caja-helpers";
import type { AccountingPeriod, ExpenseItem } from "./types";

interface CajaExpensesTabProps {
  expensesList: ExpenseItem[];
  filteredExpenses: ExpenseItem[];
  expensesPeriodTotals: {
    total: number;
    totalCash: number;
    totalTransfer: number;
    count: number;
  };
  selectedExpenseCat: string;
  setSelectedExpenseCat: (cat: string) => void;
  expensePeriod: AccountingPeriod;
  setExpensePeriod: (p: AccountingPeriod) => void;
  expenseCustomDate: string;
  setExpenseCustomDate: (d: string) => void;
  expenseStartDate: string;
  setExpenseStartDate: (d: string) => void;
  expenseEndDate: string;
  setExpenseEndDate: (d: string) => void;
  isExpensesLoading: boolean;
  onRefresh: () => void;
  onOpenExpenseModal: () => void;
  onDeleteExpense: (id: string) => void;
}

export function CajaExpensesTab({
  expensesList,
  filteredExpenses,
  expensesPeriodTotals,
  selectedExpenseCat,
  setSelectedExpenseCat,
  expensePeriod,
  setExpensePeriod,
  expenseCustomDate,
  setExpenseCustomDate,
  expenseStartDate,
  setExpenseStartDate,
  expenseEndDate,
  setExpenseEndDate,
  isExpensesLoading,
  onRefresh,
  onOpenExpenseModal,
  onDeleteExpense,
}: CajaExpensesTabProps) {
  return (
        <div className="p-4 sm:p-6 space-y-4 overflow-y-auto">
          {/* Encabezado */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-gray-800">
            <div>
              <h2 className="text-sm font-black text-white flex items-center gap-2">
                <TrendingDown className="w-4 h-4 text-rose-400" />
                <span>Libro Oficial de Gastos y Salidas de Caja</span>
              </h2>
              <p className="text-[11px] text-gray-400">
                Registra compras de carbón, pollo de emergencia, verduras de plaza, empaques y adelantos.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenExpenseModal}
              className="px-4 py-2 bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-black text-xs rounded-xl shadow-md flex items-center gap-1.5 transition-all self-start sm:self-auto"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Registrar Nuevo Gasto</span>
            </button>
          </div>

          {/* Selector de Períodos: Día, Semana, Mes, Año y Personalizado */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-2 border-b border-gray-800/80">
            <div className="flex items-center gap-1.5 bg-[#161a22] p-1 rounded-2xl border border-gray-800 overflow-x-auto">
              <button
                type="button"
                onClick={() => setExpensePeriod("day")}
                className={`py-1.5 px-3 rounded-xl text-xs font-black transition-all whitespace-nowrap ${
                  expensePeriod === "day"
                    ? "bg-amber-500 text-black shadow-md"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                Día
              </button>
              <button
                type="button"
                onClick={() => setExpensePeriod("week")}
                className={`py-1.5 px-3 rounded-xl text-xs font-black transition-all whitespace-nowrap ${
                  expensePeriod === "week"
                    ? "bg-amber-500 text-black shadow-md"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                Semana
              </button>
              <button
                type="button"
                onClick={() => setExpensePeriod("month")}
                className={`py-1.5 px-3 rounded-xl text-xs font-black transition-all whitespace-nowrap ${
                  expensePeriod === "month"
                    ? "bg-amber-500 text-black shadow-md"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                Mes
              </button>
              <button
                type="button"
                onClick={() => setExpensePeriod("year")}
                className={`py-1.5 px-3 rounded-xl text-xs font-black transition-all whitespace-nowrap ${
                  expensePeriod === "year"
                    ? "bg-amber-500 text-black shadow-md"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                Año
              </button>
              <button
                type="button"
                onClick={() => setExpensePeriod("custom")}
                className={`py-1.5 px-3 rounded-xl text-xs font-black transition-all whitespace-nowrap flex items-center gap-1 ${
                  expensePeriod === "custom"
                    ? "bg-gradient-to-r from-amber-500 to-orange-500 text-black shadow-md"
                    : "text-amber-400/80 hover:text-amber-300"
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Personalizado</span>
              </button>
            </div>

            {/* Selector de Fechas Según Período */}
            {expensePeriod === "custom" ? (
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5 bg-[#181b24] border border-gray-800 rounded-xl px-2.5 py-1">
                  <span className="text-[10px] text-gray-400 font-bold uppercase">Desde:</span>
                  <input
                    type="date"
                    value={expenseStartDate}
                    onChange={(e) => setExpenseStartDate(e.target.value)}
                    className="bg-transparent text-white text-xs outline-none font-mono"
                  />
                </div>
                <div className="flex items-center gap-1.5 bg-[#181b24] border border-gray-800 rounded-xl px-2.5 py-1">
                  <span className="text-[10px] text-gray-400 font-bold uppercase">Hasta:</span>
                  <input
                    type="date"
                    value={expenseEndDate}
                    onChange={(e) => setExpenseEndDate(e.target.value)}
                    className="bg-transparent text-white text-xs outline-none font-mono"
                  />
                </div>
                <button
                  type="button"
                  onClick={onRefresh}
                  className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black text-xs shadow transition-all active:scale-95 flex items-center gap-1"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isExpensesLoading ? "animate-spin" : ""}`} />
                  <span>Filtrar</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-400 font-bold">
                  {expensePeriod === "day"
                    ? "Fecha:"
                    : expensePeriod === "week"
                    ? "Semana de:"
                    : expensePeriod === "month"
                    ? "Mes de referencia:"
                    : "Año:"}
                </span>
                <input
                  type="date"
                  value={expenseCustomDate}
                  onChange={(e) => setExpenseCustomDate(e.target.value)}
                  className="bg-[#181b24] border border-gray-800 text-white text-xs px-3 py-1.5 rounded-xl outline-none focus:border-amber-500"
                />
                <button
                  type="button"
                  onClick={onRefresh}
                  className="p-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-300 transition-colors"
                  title="Actualizar gastos"
                >
                  <RefreshCw className={`w-4 h-4 ${isExpensesLoading ? "animate-spin" : ""}`} />
                </button>
              </div>
            )}
          </div>

          {/* Tarjeta Resumen Consolidado del Período */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#14161f] border border-gray-800/80 rounded-2xl p-3.5 sm:p-4 shadow-md">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                Total Gastos ({expensePeriod === "day" ? "Día" : expensePeriod === "week" ? "Semana" : expensePeriod === "month" ? "Mes" : expensePeriod === "year" ? "Año" : "Personalizado"})
              </span>
              <div className="text-xl sm:text-2xl font-black text-rose-400 tracking-tight">
                -{formatPrice(expensesPeriodTotals.total)}
              </div>
              <span className="text-[10px] text-gray-500 font-medium block">
                {expensesPeriodTotals.count} {expensesPeriodTotals.count === 1 ? "salida registrada" : "salidas registradas"}
              </span>
            </div>
            <div className="space-y-1 sm:border-l sm:border-gray-800 sm:pl-4">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                Efectivo de Caja
              </span>
              <div className="text-base sm:text-lg font-black text-white">
                {formatPrice(expensesPeriodTotals.totalCash)}
              </div>
              <span className="text-[10px] text-gray-500 block">Salidas directas del cajón</span>
            </div>
            <div className="space-y-1 sm:border-l sm:border-gray-800 sm:pl-4">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                Transferencias / Digital
              </span>
              <div className="text-base sm:text-lg font-black text-white">
                {formatPrice(expensesPeriodTotals.totalTransfer)}
              </div>
              <span className="text-[10px] text-gray-500 block">Pagos por Nequi / Bancolombia</span>
            </div>
          </div>

          {/* Filtros rápidos por categoría de gasto */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
            <button
              type="button"
              onClick={() => setSelectedExpenseCat("ALL")}
              className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all ${
                selectedExpenseCat === "ALL"
                  ? "bg-amber-500 text-black font-black shadow-sm"
                  : "bg-gray-800 text-gray-400 hover:text-white"
              }`}
            >
              Todas ({expensesList.length})
            </button>
            {Object.keys(EXPENSE_CATEGORIES).map((k) => {
              const catCount = expensesList.filter((e) => e.category === k).length;
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => setSelectedExpenseCat(k)}
                  className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all flex items-center gap-1 ${
                    selectedExpenseCat === k
                      ? "bg-amber-500 text-black font-black shadow-sm"
                      : "bg-gray-800 text-gray-400 hover:text-white"
                  }`}
                >
                  <span>{EXPENSE_CATEGORIES[k].icon}</span>
                  <span>{EXPENSE_CATEGORIES[k].label}</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${selectedExpenseCat === k ? "bg-black/30 text-black font-black" : "bg-gray-700 text-gray-300"}`}>
                    {catCount}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Lista de Gastos */}
          {isExpensesLoading ? (
            <div className="py-16 text-center text-gray-500 space-y-2">
              <RefreshCw className="w-7 h-7 text-amber-500 mx-auto animate-spin" />
              <p className="text-xs font-bold text-gray-400">Cargando libro de gastos...</p>
            </div>
          ) : filteredExpenses.length === 0 ? (
            <div className="py-16 text-center text-gray-500 space-y-2">
              <TrendingDown className="w-8 h-8 text-gray-600 mx-auto" />
              <p className="text-xs font-bold">No hay gastos registrados en este período y categoría</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredExpenses.map((exp) => {
                const cat = EXPENSE_CATEGORIES[exp.category] || { label: exp.category, icon: "🏷️", color: "text-gray-400", badgeBg: "bg-gray-800" };
                return (
                  <div
                    key={exp.id}
                    className="bg-[#181b24] border border-gray-800 rounded-2xl p-3.5 space-y-2.5 flex flex-col justify-between shadow-lg"
                  >
                    <div className="flex justify-between items-start">
                      <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${cat.badgeBg} ${cat.color} flex items-center gap-1`}>
                        <span>{cat.icon}</span>
                        <span>{cat.label}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteExpense(exp.id)}
                        className="text-gray-500 hover:text-rose-400 transition-colors p-1"
                        title="Eliminar gasto"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div>
                      <h4 className="text-xs font-bold text-white line-clamp-2">
                        {exp.description}
                      </h4>
                      <p className="text-[10px] text-gray-400 mt-1">
                        {formatDate(exp.date)} • {formatTime(exp.date)}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-gray-800 flex justify-between items-center text-xs">
                      <div>
                        <span className="text-[9px] text-gray-400 block font-bold">
                          {exp.paymentMethod === "CASH" ? "💵 Efectivo Caja" : "📱 Transferencia"}
                        </span>
                        <span className="text-[10px] text-gray-300">
                          {exp.responsible || "Caja"}
                        </span>
                      </div>
                      <span className="text-sm font-black text-rose-400">
                        -{formatPrice(exp.amount)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
  );
}
