"use client";

import {
  Trash2,
  CreditCard,
  RotateCcw,
  Ban,
  ChevronDown,
  SlidersHorizontal,
} from "lucide-react";
import { formatPrice, formatTime } from "@/lib/formatters";
import type { TableSessionData } from "@/types";

interface TablesHistoryTabProps {
  todaySessions: TableSessionData[];
  totalCollectedToday: number;
  activeActionsMenuSessionId: string | null;
  setActiveActionsMenuSessionId: React.Dispatch<React.SetStateAction<string | null>>;
  onRequestReactivateSession: (session: TableSessionData) => void;
  onRequestCancelSession: (session: TableSessionData) => void;
  onRequestDeleteSession: (session: TableSessionData) => void;
  onOpenEditPaymentModal: (session: TableSessionData) => void;
}

export function TablesHistoryTab({
  todaySessions,
  totalCollectedToday,
  activeActionsMenuSessionId,
  setActiveActionsMenuSessionId,
  onRequestReactivateSession,
  onRequestCancelSession,
  onRequestDeleteSession,
  onOpenEditPaymentModal,
}: TablesHistoryTabProps) {
  return (
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-[#14161a] p-4 rounded-2xl border border-gray-800">
            <div>
              <span className="text-xs font-bold text-gray-400 uppercase">
                Total Recaudado Hoy en Mesas
              </span>
              <h2 className="text-2xl font-black text-amber-400">
                {formatPrice(totalCollectedToday)}
              </h2>
            </div>
            <span className="text-xs font-bold text-gray-400 bg-gray-800/80 px-3 py-1.5 rounded-xl">
              {todaySessions.length} cuentas cobradas
            </span>
          </div>

          <div className="bg-[#14161a] border border-gray-800 rounded-3xl">
            {todaySessions.length === 0 ? (
              <p className="p-8 text-center text-xs text-gray-500">
                No se han registrado pagos de mesas el día de hoy.
              </p>
            ) : (
              <div className="divide-y divide-gray-800">
                {todaySessions.map((session) => {
                  const closeTime = session.closedAt
                    ? formatTime(session.closedAt)
                    : "--:--";

                  return (
                    <div
                      key={session.id}
                      className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 hover:bg-gray-900/30 transition-all text-xs first:rounded-t-3xl last:rounded-b-3xl"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          {session.tableNumber.startsWith("BARRA") ? (
                            <span className="font-black text-amber-400 text-sm flex items-center gap-1.5">
                              <span>🥡</span> {session.tableNumber}
                            </span>
                          ) : (
                            <span className="font-black text-white text-sm">
                              Mesa #{session.tableNumber}
                            </span>
                          )}
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                              session.status === "CANCELLED"
                                ? "bg-rose-950 text-rose-300 border border-rose-800"
                                : session.tableNumber.startsWith("BARRA")
                                ? "bg-amber-950/80 text-amber-300 border border-amber-800"
                                : "bg-emerald-950 text-emerald-300 border border-emerald-800"
                            }`}
                          >
                            {session.status === "CANCELLED"
                              ? "VENTA ANULADA"
                              : session.tableNumber.startsWith("BARRA")
                              ? "LLEVAR / BARRA"
                              : "PAGADA"}
                          </span>
                          <span className="text-gray-400">🕒 {closeTime}</span>
                        </div>
                        <p className="text-[11px] text-gray-400">
                          Cobrado por: {session.closedBy || "Caja"} • Atendido: {session.waiter?.name || "Sin asignar"}
                        </p>
                        <div className="text-[10px] text-gray-500">
                          {session.items
                            .filter((i) => i.status !== "CANCELLED")
                            .map((i) => `${i.quantity}x ${i.dishName}`)
                            .join(", ")}
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row items-end sm:items-center gap-3 self-end lg:self-auto">
                        <div className="text-right">
                          <span className="text-base font-black text-amber-400 block">
                            {formatPrice(session.total)}
                          </span>
                          <span className="text-[10px] text-gray-500">
                            {session.items.filter((i) => i.status !== "CANCELLED").length} productos
                          </span>
                        </div>

                        {/* Botón Único de Opciones con Menú Desplegable */}
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() =>
                              setActiveActionsMenuSessionId(
                                activeActionsMenuSessionId === session.id ? null : session.id
                              )
                            }
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all border shadow-sm active:scale-95 ${
                              activeActionsMenuSessionId === session.id
                                ? "bg-amber-500/20 border-amber-500/50 text-amber-300"
                                : "bg-gray-800 hover:bg-gray-700 border-gray-700/80 text-gray-200 hover:text-white"
                            }`}
                          >
                            <SlidersHorizontal className="w-3.5 h-3.5 text-amber-400" />
                            <span>Opciones</span>
                            <ChevronDown
                              className={`w-3.5 h-3.5 text-gray-400 transition-transform duration-200 ${
                                activeActionsMenuSessionId === session.id ? "rotate-180 text-amber-400" : ""
                              }`}
                            />
                          </button>

                          {/* Menú Desplegable con las 4 Opciones: Reactivar, Pago, Anular y Eliminar */}
                          {activeActionsMenuSessionId === session.id && (
                            <>
                              {/* Backdrop transparente para cerrar al hacer clic afuera */}
                              <div
                                className="fixed inset-0 z-30"
                                onClick={() => setActiveActionsMenuSessionId(null)}
                              />

                              <div className="absolute right-0 top-full mt-1.5 z-40 w-56 bg-[#161922] border border-gray-700/90 rounded-2xl shadow-2xl p-1.5 space-y-1 animate-in fade-in zoom-in-95 duration-150">
                                {/* 1. Reactivar Cuenta */}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveActionsMenuSessionId(null);
                                    onRequestReactivateSession(session);
                                  }}
                                  className="w-full px-3 py-2 rounded-xl text-left text-xs font-bold text-amber-300 hover:bg-amber-500/10 flex items-center gap-2.5 transition-all"
                                >
                                  <div className="w-7 h-7 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0">
                                    <RotateCcw className="w-3.5 h-3.5" />
                                  </div>
                                  <div>
                                    <span className="block font-black leading-tight">Reactivar Cuenta</span>
                                    <span className="text-[10px] text-gray-400 font-normal">Volver a abrir mesa</span>
                                  </div>
                                </button>

                                {/* 2. Cambiar Método de Pago */}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveActionsMenuSessionId(null);
                                    onOpenEditPaymentModal(session);
                                  }}
                                  className="w-full px-3 py-2 rounded-xl text-left text-xs font-bold text-blue-300 hover:bg-blue-500/10 flex items-center gap-2.5 transition-all"
                                >
                                  <div className="w-7 h-7 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 shrink-0">
                                    <CreditCard className="w-3.5 h-3.5" />
                                  </div>
                                  <div>
                                    <span className="block font-black leading-tight">Cambiar Pago</span>
                                    <span className="text-[10px] text-gray-400 font-normal">Efectivo, Nequi, Tarjeta</span>
                                  </div>
                                </button>

                                {/* 3. Anular Venta */}
                                {session.status !== "CANCELLED" && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveActionsMenuSessionId(null);
                                      onRequestCancelSession(session);
                                    }}
                                    className="w-full px-3 py-2 rounded-xl text-left text-xs font-bold text-rose-300 hover:bg-rose-500/10 flex items-center gap-2.5 transition-all"
                                  >
                                    <div className="w-7 h-7 rounded-lg bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 shrink-0">
                                      <Ban className="w-3.5 h-3.5" />
                                    </div>
                                    <div>
                                      <span className="block font-black leading-tight">Anular Venta</span>
                                      <span className="text-[10px] text-gray-400 font-normal">Marcar venta nula</span>
                                    </div>
                                  </button>
                                )}

                                <div className="border-t border-gray-800 my-1" />

                                {/* 4. Eliminar Registro */}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveActionsMenuSessionId(null);
                                    onRequestDeleteSession(session);
                                  }}
                                  className="w-full px-3 py-2 rounded-xl text-left text-xs font-bold text-red-400 hover:bg-red-500/10 flex items-center gap-2.5 transition-all"
                                >
                                  <div className="w-7 h-7 rounded-lg bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400 shrink-0">
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </div>
                                  <div>
                                    <span className="block font-black leading-tight">Eliminar Registro</span>
                                    <span className="text-[10px] text-gray-400 font-normal">Borrar definitivamente</span>
                                  </div>
                                </button>
                              </div>
                            </>
                          )}
                        </div>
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
