"use client";

import {
  DollarSign,
  Calendar,
  RefreshCw,
  Trash2,
  TrendingDown,
  Flame,
} from "lucide-react";
import { formatPrice, formatDate } from "@/lib/formatters";
import { EXPENSE_CATEGORIES } from "@/lib/caja-helpers";
import type { AccountingPeriod, ReportData } from "./types";

interface CajaReportsTabProps {
  reportData: ReportData | null;
  reportPeriod: AccountingPeriod;
  setReportPeriod: (p: AccountingPeriod) => void;
  customDate: string;
  setCustomDate: (d: string) => void;
  customStartDate: string;
  setCustomStartDate: (d: string) => void;
  customEndDate: string;
  setCustomEndDate: (d: string) => void;
  isReportLoading: boolean;
  canClearHistory?: boolean;
  onRefresh: () => void;
  onOpenClearHistory: () => void;
}

export function CajaReportsTab({
  reportData,
  reportPeriod,
  setReportPeriod,
  customDate,
  setCustomDate,
  customStartDate,
  setCustomStartDate,
  customEndDate,
  setCustomEndDate,
  isReportLoading,
  canClearHistory = false,
  onRefresh,
  onOpenClearHistory,
}: CajaReportsTabProps) {
  return (
        <div className="p-4 sm:p-6 space-y-5 overflow-y-auto">
          {/* Selector de Períodos: Día, Semana, Mes, Año y Personalizado */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-gray-800">
            <div className="flex items-center gap-1.5 bg-[#161a22] p-1 rounded-2xl border border-gray-800 overflow-x-auto">
              <button
                type="button"
                onClick={() => setReportPeriod("day")}
                className={`py-1.5 px-3 rounded-xl text-xs font-black transition-all whitespace-nowrap ${
                  reportPeriod === "day"
                    ? "bg-amber-500 text-black shadow-md"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                Día
              </button>
              <button
                type="button"
                onClick={() => setReportPeriod("week")}
                className={`py-1.5 px-3 rounded-xl text-xs font-black transition-all whitespace-nowrap ${
                  reportPeriod === "week"
                    ? "bg-amber-500 text-black shadow-md"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                Semana
              </button>
              <button
                type="button"
                onClick={() => setReportPeriod("month")}
                className={`py-1.5 px-3 rounded-xl text-xs font-black transition-all whitespace-nowrap ${
                  reportPeriod === "month"
                    ? "bg-amber-500 text-black shadow-md"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                Mes
              </button>
              <button
                type="button"
                onClick={() => setReportPeriod("year")}
                className={`py-1.5 px-3 rounded-xl text-xs font-black transition-all whitespace-nowrap ${
                  reportPeriod === "year"
                    ? "bg-amber-500 text-black shadow-md"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                Año
              </button>
              <button
                type="button"
                onClick={() => setReportPeriod("custom")}
                className={`py-1.5 px-3 rounded-xl text-xs font-black transition-all whitespace-nowrap flex items-center gap-1 ${
                  reportPeriod === "custom"
                    ? "bg-gradient-to-r from-amber-500 to-orange-500 text-black shadow-md"
                    : "text-amber-400/80 hover:text-amber-300"
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Personalizado</span>
              </button>
            </div>

            {/* Selector de Fechas Según Período */}
            {reportPeriod === "custom" ? (
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5 bg-[#181b24] border border-gray-800 rounded-xl px-2.5 py-1">
                  <span className="text-[10px] text-gray-400 font-bold uppercase">Desde:</span>
                  <input
                    type="date"
                    value={customStartDate}
                    onChange={(e) => setCustomStartDate(e.target.value)}
                    className="bg-transparent text-white text-xs outline-none font-mono"
                  />
                </div>
                <div className="flex items-center gap-1.5 bg-[#181b24] border border-gray-800 rounded-xl px-2.5 py-1">
                  <span className="text-[10px] text-gray-400 font-bold uppercase">Hasta:</span>
                  <input
                    type="date"
                    value={customEndDate}
                    onChange={(e) => setCustomEndDate(e.target.value)}
                    className="bg-transparent text-white text-xs outline-none font-mono"
                  />
                </div>
                <button
                  type="button"
                  onClick={onRefresh}
                  className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black text-xs shadow transition-all active:scale-95"
                >
                  Filtrar
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-400 font-bold">
                  {reportPeriod === "day"
                    ? "Fecha:"
                    : reportPeriod === "month"
                    ? "Mes de referencia:"
                    : reportPeriod === "year"
                    ? "Año:"
                    : "Fecha base:"}
                </span>
                <input
                  type="date"
                  value={customDate}
                  onChange={(e) => setCustomDate(e.target.value)}
                  className="bg-[#181b24] border border-gray-800 text-white text-xs px-3 py-1.5 rounded-xl outline-none focus:border-amber-500"
                />
                <button
                  type="button"
                  onClick={onRefresh}
                  className="p-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-300"
                  title="Actualizar reporte"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* Subtítulo de Confirmación del Rango Activo & Botón de Limpieza */}
          {reportData?.periodLabel && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-gray-400 px-1">
              <span className="flex items-center gap-1.5 text-amber-400 font-bold">
                <Calendar className="w-3.5 h-3.5" />
                <span>{reportData.periodLabel}</span>
                <span className="text-[11px] text-gray-500 font-normal">
                  (Del {formatDate(reportData.startDate)} al{" "}
                  {formatDate(reportData.endDate)})
                </span>
              </span>

              {/* Botón de Limpieza de Historial / Pruebas (Exclusivo Super Admin) */}
              {canClearHistory && (
                <button
                  type="button"
                  onClick={onOpenClearHistory}
                  className="px-3 py-1.5 rounded-xl bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 font-bold text-[11px] border border-rose-800/40 flex items-center gap-1.5 self-start sm:self-auto transition-all"
                  title="Eliminar o limpiar cuentas de prueba en un rango de fechas con autorización PIN"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Limpiar Historial / Pruebas</span>
                </button>
              )}
            </div>
          )}

          {isReportLoading ? (
            <div className="py-20 text-center text-gray-500 space-y-2">
              <RefreshCw className="w-8 h-8 animate-spin mx-auto text-amber-400" />
              <p className="text-xs font-bold">Calculando balance financiero del período...</p>
            </div>
          ) : reportData ? (
            <>
              {/* Tarjetas Maestras de Resumen */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-[#161a24] border border-gray-800 p-4 rounded-2xl space-y-1 shadow-md">
                  <span className="text-[10px] font-black text-gray-400 uppercase tracking-wider block">
                    VENTAS TOTALES
                  </span>
                  <div className="text-2xl font-black text-amber-400">
                    {formatPrice(reportData.summary.totalSales)}
                  </div>
                  <p className="text-[10px] text-gray-500">
                    {reportData.summary.ordersCount} pedidos atendidos
                  </p>
                </div>

                <div className="bg-[#161a24] border border-gray-800 p-4 rounded-2xl space-y-1 shadow-md">
                  <span className="text-[10px] font-black text-gray-400 uppercase tracking-wider block">
                    GASTOS OPERATIVOS
                  </span>
                  <div className="text-2xl font-black text-rose-400">
                    {formatPrice(reportData.summary.totalExpenses)}
                  </div>
                  <p className="text-[10px] text-gray-500">
                    {reportData.summary.expensesCount} salidas registradas
                  </p>
                </div>

                <div className="bg-[#161a24] border border-emerald-500/30 p-4 rounded-2xl space-y-1 shadow-md">
                  <span className="text-[10px] font-black text-emerald-400 uppercase tracking-wider block">
                    UTILIDAD NETA OPERATIVA
                  </span>
                  <div className="text-2xl font-black text-emerald-300">
                    {formatPrice(reportData.summary.netProfit)}
                  </div>
                  <p className="text-[10px] text-gray-500">
                    Ingresos netos después de gastos
                  </p>
                </div>

                <div className="bg-[#161a24] border border-gray-800 p-4 rounded-2xl space-y-1 shadow-md">
                  <span className="text-[10px] font-black text-gray-400 uppercase tracking-wider block">
                    TICKET PROMEDIO
                  </span>
                  <div className="text-2xl font-black text-white">
                    {formatPrice(reportData.summary.averageTicket)}
                  </div>
                  <p className="text-[10px] text-gray-500">
                    Promedio consumido por cuenta
                  </p>
                </div>
              </div>

              {/* Comparativas: Formas de Pago y Gastos por Categoría */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Distribución de Ventas por Método */}
                <div className="bg-[#14161f] border border-gray-800 rounded-2xl p-4 space-y-3">
                  <h3 className="text-xs font-black text-white flex items-center gap-1.5 border-b border-gray-800 pb-2">
                    <DollarSign className="w-4 h-4 text-amber-400" />
                    <span>Desglose por Formas de Pago</span>
                  </h3>

                  <div className="space-y-2.5 text-xs">
                    <div>
                      <div className="flex justify-between font-bold mb-1">
                        <span className="text-amber-400 flex items-center gap-1">💵 Efectivo</span>
                        <span>{formatPrice(reportData.salesBreakdown.cash)}</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-gray-800 overflow-hidden">
                        <div
                          className="h-full bg-amber-500"
                          style={{
                            width: `${reportData.summary.totalSales > 0 ? (reportData.salesBreakdown.cash / reportData.summary.totalSales) * 100 : 0}%`,
                          }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between font-bold mb-1">
                        <span className="text-indigo-400 flex items-center gap-1">🟣 Nequi / Digital</span>
                        <span>{formatPrice(reportData.salesBreakdown.digital)}</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-gray-800 overflow-hidden">
                        <div
                          className="h-full bg-indigo-500"
                          style={{
                            width: `${reportData.summary.totalSales > 0 ? (reportData.salesBreakdown.digital / reportData.summary.totalSales) * 100 : 0}%`,
                          }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between font-bold mb-1">
                        <span className="text-sky-400 flex items-center gap-1">💳 Tarjeta / Datáfono</span>
                        <span>{formatPrice(reportData.salesBreakdown.card)}</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-gray-800 overflow-hidden">
                        <div
                          className="h-full bg-sky-500"
                          style={{
                            width: `${reportData.summary.totalSales > 0 ? (reportData.salesBreakdown.card / reportData.summary.totalSales) * 100 : 0}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-gray-800 flex justify-between text-[11px] text-gray-400">
                    <span>Ventas en Salón Mesas: <strong className="text-white">{formatPrice(reportData.salesBreakdown.mesas)}</strong></span>
                    <span>Mostrador Barra: <strong className="text-white">{formatPrice(reportData.salesBreakdown.barra)}</strong></span>
                  </div>
                </div>

                {/* Gastos por Categoría */}
                <div className="bg-[#14161f] border border-gray-800 rounded-2xl p-4 space-y-3">
                  <h3 className="text-xs font-black text-white flex items-center gap-1.5 border-b border-gray-800 pb-2">
                    <TrendingDown className="w-4 h-4 text-rose-400" />
                    <span>Gastos por Categoría</span>
                  </h3>

                  {reportData.expensesBreakdown.byCategory.length === 0 ? (
                    <p className="text-xs text-gray-500 py-6 text-center italic">
                      No hay gastos registrados en el período seleccionado.
                    </p>
                  ) : (
                    <div className="space-y-2 text-xs max-h-48 overflow-y-auto pr-1">
                      {reportData.expensesBreakdown.byCategory.map((c) => {
                        const cat = EXPENSE_CATEGORIES[c.category] || { icon: "🏷️", color: "text-gray-300" };
                        return (
                          <div key={c.category} className="flex justify-between items-center bg-[#181b24] p-2 rounded-xl border border-gray-800">
                            <span className="flex items-center gap-1.5 text-gray-200">
                              <span>{cat.icon}</span>
                              <span>{c.label} ({c.count})</span>
                            </span>
                            <span className="font-black text-rose-400">{formatPrice(c.amount)}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Platos más vendidos */}
              {reportData.topDishes.length > 0 && (
                <div className="bg-[#14161f] border border-gray-800 rounded-2xl p-4 space-y-3">
                  <h3 className="text-xs font-black text-white flex items-center gap-1.5 border-b border-gray-800 pb-2">
                    <Flame className="w-4 h-4 text-orange-400" />
                    <span>Platos Más Vendidos en el Período</span>
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {reportData.topDishes.map((d, idx) => (
                      <div key={idx} className="bg-[#181b24] p-3 rounded-xl border border-gray-800 text-center space-y-1">
                        <span className="text-[10px] font-black text-amber-400 block truncate">#{idx + 1} {d.name}</span>
                        <div className="text-base font-black text-white">{d.quantity} <span className="text-[10px] text-gray-400 font-normal">uds</span></div>
                        <span className="text-[10px] text-gray-400 block">{formatPrice(d.revenue)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : null}
        </div>
  );
}
