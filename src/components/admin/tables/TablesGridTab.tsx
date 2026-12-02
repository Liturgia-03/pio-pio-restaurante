"use client";

import { Utensils, Clock } from "lucide-react";
import { formatPrice } from "@/lib/formatters";
import type { TableCardData } from "@/types";
import type { TableFilter } from "./constants";

interface TablesGridTabProps {
  tablesData: TableCardData[];
  filteredTables: TableCardData[];
  counts: {
    open: number;
    pending: number;
    billRequested: number;
    free: number;
    pendingDelivery: number;
  };
  selectedTable: TableCardData | null;
  tableFilter: TableFilter;
  setTableFilter: React.Dispatch<React.SetStateAction<TableFilter>>;
  totalInTables: number;
  onSelectTable: (table: TableCardData) => void;
}

export function TablesGridTab({
  tablesData,
  filteredTables,
  counts,
  selectedTable,
  tableFilter,
  setTableFilter,
  totalInTables,
  onSelectTable,
}: TablesGridTabProps) {
  return (
        <div className="space-y-6">
          {/* Tarjetas métricas superiores interactivas */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <button
              type="button"
              onClick={() => setTableFilter((prev) => (prev === "open" ? "all" : "open"))}
              className={`p-4 rounded-2xl space-y-1 text-left border transition-all ${
                tableFilter === "open"
                  ? "bg-blue-900/60 border-2 border-blue-400 ring-2 ring-blue-500/40"
                  : "bg-[#14161a] border-blue-900/40 hover:border-blue-700/60"
              }`}
            >
              <span className="text-[10px] uppercase font-bold text-blue-400 block">
                Total por Cobrar en Mesas
              </span>
              <span className="text-xl font-black text-amber-400">
                {formatPrice(totalInTables)}
              </span>
              <span className="text-[11px] text-gray-400 block">
                {(counts?.open || 0) + (counts?.billRequested || 0)} mesa(s) con cuenta abierta
              </span>
            </button>

            <button
              type="button"
              onClick={() => setTableFilter((prev) => (prev === "billRequested" ? "all" : "billRequested"))}
              className={`p-4 rounded-2xl space-y-1 text-left border transition-all ${
                tableFilter === "billRequested"
                  ? "bg-purple-900/60 border-2 border-purple-400 ring-2 ring-purple-500/40"
                  : "bg-[#14161a] border-purple-900/40 hover:border-purple-700/60"
              }`}
            >
              <span className="text-[10px] uppercase font-bold text-purple-400 block">
                Pidiendo Cuenta a Caja
              </span>
              <span className="text-xl font-black text-purple-300">
                {counts?.billRequested || 0}
              </span>
              <span className="text-[11px] text-gray-400 block">
                Clientes listos para pagar
              </span>
            </button>

            <button
              type="button"
              onClick={() => setTableFilter((prev) => (prev === "pending" ? "all" : "pending"))}
              className={`p-4 rounded-2xl space-y-1 text-left border transition-all ${
                (counts?.pending || 0) > 0
                  ? tableFilter === "pending"
                    ? "bg-amber-600 border-2 border-white ring-2 ring-amber-400 text-white"
                    : "bg-amber-950/60 border-amber-500 animate-pulse text-amber-200"
                  : tableFilter === "pending"
                  ? "bg-amber-900/40 border-2 border-amber-400 text-amber-300"
                  : "bg-[#14161a] border-amber-900/30 text-gray-400"
              }`}
            >
              <span className="text-[10px] uppercase font-bold text-amber-400 block">
                Pedidos QR Pendientes
              </span>
              <span className="text-xl font-black text-amber-400">
                {counts?.pending || 0}
              </span>
              <span className="text-[11px] block">
                Esperando confirmación
              </span>
            </button>

            <button
              type="button"
              onClick={() => setTableFilter((prev) => (prev === "free" ? "all" : "free"))}
              className={`p-4 rounded-2xl space-y-1 text-left border transition-all ${
                tableFilter === "free"
                  ? "bg-emerald-900/60 border-2 border-emerald-400 ring-2 ring-emerald-500/40"
                  : "bg-[#14161a] border-emerald-900/40 hover:border-emerald-700/60"
              }`}
            >
              <span className="text-[10px] uppercase font-bold text-emerald-400 block">
                Mesas Libres
              </span>
              <span className="text-xl font-black text-emerald-400">
                {counts?.free || 0}
              </span>
              <span className="text-[11px] text-gray-400 block">
                Disponibles para comensales
              </span>
            </button>
          </div>

          {/* Filtros rápidos por estado y contador */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
              <button
                type="button"
                onClick={() => setTableFilter("all")}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  tableFilter === "all"
                    ? "bg-white text-black font-black shadow"
                    : "bg-gray-800/80 text-gray-400 hover:text-white border border-gray-700/50"
                }`}
              >
                Todas ({tablesData.length})
              </button>
              <button
                type="button"
                onClick={() => setTableFilter("free")}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  tableFilter === "free"
                    ? "bg-emerald-500 text-black font-black shadow"
                    : "bg-emerald-950/40 text-emerald-400 hover:bg-emerald-900/40 border border-emerald-800/50"
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                Libres ({counts?.free || 0})
              </button>
              <button
                type="button"
                onClick={() => setTableFilter("pending")}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  tableFilter === "pending"
                    ? "bg-amber-400 text-black font-black shadow"
                    : "bg-amber-950/40 text-amber-400 hover:bg-amber-900/40 border border-amber-800/50"
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                QR x Confirmar ({counts?.pending || 0})
              </button>
              <button
                type="button"
                onClick={() => setTableFilter("open")}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  tableFilter === "open"
                    ? "bg-blue-500 text-white font-black shadow"
                    : "bg-blue-950/40 text-blue-400 hover:bg-blue-900/40 border border-blue-800/50"
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-blue-400" />
                Ocupadas ({counts?.open || 0})
              </button>
              <button
                type="button"
                onClick={() => setTableFilter("pendingDelivery")}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  tableFilter === "pendingDelivery"
                    ? "bg-amber-500 text-black font-black shadow"
                    : "bg-amber-950/40 text-amber-300 hover:bg-amber-900/40 border border-amber-700/50"
                }`}
              >
                <Clock className="w-3 h-3 text-amber-400" />
                Por Entregar ({counts?.pendingDelivery || 0})
              </button>
              <button
                type="button"
                onClick={() => setTableFilter("billRequested")}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  tableFilter === "billRequested"
                    ? "bg-purple-500 text-white font-black shadow"
                    : "bg-purple-950/40 text-purple-400 hover:bg-purple-900/40 border border-purple-800/50"
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-purple-400 animate-ping" />
                Pidiendo Cuenta ({counts?.billRequested || 0})
              </button>
            </div>

            <span className="text-xs text-gray-400 font-bold">
              {filteredTables.length} mesas visibles
            </span>
          </div>

          {/* Cuadrícula de Mesas Rectangulares Compactas a Color Completo */}
          {filteredTables.length === 0 ? (
            <div className="text-center py-10 bg-[#14161a] border border-gray-800 rounded-3xl p-6 space-y-2">
              <Utensils className="w-10 h-10 text-gray-600 mx-auto" />
              <p className="text-xs font-bold text-gray-300">
                No hay mesas en esta categoría actualmente.
              </p>
              <button
                type="button"
                onClick={() => setTableFilter("all")}
                className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-xs text-amber-400 font-bold rounded-xl"
              >
                Ver Todas las Mesas
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 sm:gap-3">
              {filteredTables.map((table) => {
                const isFree = table.status === "FREE";
                const isPending = table.status === "PENDING_CONFIRMATION";
                const isOpen = table.status === "OPEN";
                const isBillReq = table.status === "BILL_REQUESTED";
                const isSelected = selectedTable?.tableNumber === table.tableNumber;

                return (
                  <button
                    key={table.tableNumber}
                    type="button"
                    onClick={() => onSelectTable(table)}
                    className={`relative flex flex-col justify-between p-3 rounded-2xl border text-left transition-all active:scale-95 min-h-[82px] sm:min-h-[88px] shadow-sm ${
                      isSelected
                        ? "ring-2 ring-amber-400 border-amber-400 shadow-lg scale-[1.02] z-10"
                        : ""
                    } ${
                      isFree
                        ? "bg-emerald-950/25 border-emerald-500/30 hover:border-emerald-500/60 hover:bg-emerald-950/35 text-gray-200"
                        : isPending
                        ? "bg-amber-950/40 border-2 border-amber-500/80 text-amber-200 animate-pulse shadow-md shadow-amber-500/10"
                        : isBillReq
                        ? "bg-purple-950/35 border-2 border-purple-500/70 hover:border-purple-400 text-purple-200 animate-pulse shadow-md shadow-purple-950/30"
                        : "bg-blue-950/30 border-blue-500/40 hover:border-blue-500/70 hover:bg-blue-950/40 text-gray-200"
                    }`}
                  >
                    {/* Fila Superior: Número de Mesa + Tiempo / Pulso Semafórico */}
                    <div className="flex items-center justify-between w-full">
                      <span className="text-xs sm:text-sm font-bold tracking-tight text-white">
                        Mesa #{table.tableNumber}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {table.minutesOpen !== null && (
                          <span className="text-[10px] text-gray-400 font-mono flex items-center gap-0.5">
                            <Clock className="w-2.5 h-2.5" />
                            {table.minutesOpen}m
                          </span>
                        )}
                        <span
                          className={`w-2 h-2 rounded-full flex-shrink-0 ${
                            isFree
                              ? "bg-emerald-400 shadow-sm shadow-emerald-400/50"
                              : isPending
                              ? "bg-amber-400 animate-ping"
                              : isOpen
                              ? "bg-blue-400 shadow-sm shadow-blue-400/50"
                              : "bg-purple-400 animate-ping"
                          }`}
                        />
                      </div>
                    </div>

                    {/* Fila Inferior: Estado limpio de la mesa para entrar */}
                    <div className="flex items-center justify-between w-full mt-1.5 pt-1.5 border-t border-gray-800/80 text-[11px]">
                      {isFree && (
                        <>
                          <span className="font-semibold text-emerald-400">
                            🟢 Libre
                          </span>
                          <span className="text-gray-400 text-[10px]">
                            Abrir &rarr;
                          </span>
                        </>
                      )}

                      {isPending && (
                        <>
                          <span className="font-black text-amber-300 animate-pulse">
                            🟡 QR x Confirmar
                          </span>
                          <span className="text-amber-400 font-bold text-[10px]">
                            Revisar &rarr;
                          </span>
                        </>
                      )}

                      {isOpen && (
                        <>
                          <div className="flex flex-col min-w-0">
                            <span className="font-semibold text-blue-300">
                              🔵 Ocupada
                            </span>
                            {table.hasPendingDelivery ? (
                              <span
                                className={`text-[9px] font-extrabold flex items-center gap-0.5 ${
                                  table.isOverdue ? "text-red-400 animate-pulse" : "text-amber-400"
                                }`}
                              >
                                <Clock className="w-2.5 h-2.5" />
                                {table.deliveryState === "PENDING_ADDITION" ? "Adición" : "Cocina"}:{" "}
                                {table.pendingWaitMinutes}m
                              </span>
                            ) : (
                              <span className="text-[9px] text-emerald-400 font-extrabold">
                                ✓ Servida
                              </span>
                            )}
                          </div>
                          <span className="text-gray-400 text-[10px]">
                            Entrar &rarr;
                          </span>
                        </>
                      )}

                      {isBillReq && (
                        <>
                          <span className="font-black text-purple-300">
                            🟣 Pidió Cuenta
                          </span>
                          <span className="text-purple-300 font-bold text-[10px]">
                            Cobrar &rarr;
                          </span>
                        </>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
  );
}
