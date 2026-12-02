"use client";

import { RefreshCw, ShieldCheck, ShieldAlert } from "lucide-react";
import { formatDateTime } from "@/lib/formatters";
import type { AuditLogItem } from "./types";

interface CajaAuditTabProps {
  auditLogs: AuditLogItem[];
  auditActionFilter: string;
  setAuditActionFilter: (f: string) => void;
  isAuditLoading: boolean;
  onRefresh: () => void;
}

export function CajaAuditTab({
  auditLogs,
  auditActionFilter,
  setAuditActionFilter,
  isAuditLoading,
  onRefresh,
}: CajaAuditTabProps) {
  return (
        <div className="p-4 sm:p-6 space-y-4 overflow-y-auto">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-800">
            <div>
              <h2 className="text-sm font-black text-white flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-400" />
                <span>Bitácora de Auditoría & Seguridad PIN</span>
              </h2>
              <p className="text-[11px] text-gray-400">
                Registro inmutable de todas las acciones sensibles autorizadas con PIN o contraseña de Administrador.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={auditActionFilter}
                onChange={(e) => setAuditActionFilter(e.target.value)}
                className="bg-[#14161a] border border-gray-800 rounded-xl px-3 py-1.5 text-xs text-gray-300 focus:outline-none focus:border-amber-500 font-bold"
              >
                <option value="ALL">Todas las acciones</option>
                <option value="REACTIVATE_SESSION">Reactivación de Cuentas</option>
                <option value="EDIT_PAYMENT_METHOD">Cambios de Forma de Pago</option>
                <option value="CANCEL_SESSION">Anulaciones de Venta</option>
                <option value="DELETE_SESSION">Eliminación de Cuentas</option>
                <option value="REOPEN_SHIFT">Reapertura de Turnos</option>
                <option value="CLEAR_HISTORY">Limpieza de Historial</option>
              </select>

              <button
                type="button"
                onClick={onRefresh}
                disabled={isAuditLoading}
                className="p-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white transition-all"
                title="Actualizar bitácora"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isAuditLoading ? "animate-spin" : ""}`} />
              </button>
            </div>
          </div>

          {/* Registros de Auditoría */}
          {isAuditLoading ? (
            <div className="py-20 text-center text-xs text-gray-500 flex flex-col items-center justify-center gap-2">
              <RefreshCw className="w-6 h-6 animate-spin text-amber-500" />
              <span>Cargando registros de auditoría...</span>
            </div>
          ) : auditLogs.length === 0 ? (
            <div className="py-16 text-center text-xs text-gray-500 bg-[#14161a] border border-gray-800 rounded-3xl p-8 space-y-2">
              <ShieldCheck className="w-8 h-8 text-emerald-500/40 mx-auto" />
              <p className="font-bold text-gray-400">Sin acciones críticas registradas</p>
              <p className="text-[11px] text-gray-500">
                Cada vez que un administrador use su PIN para reactivar una cuenta, cambiar un método de pago, anular una venta o reabrir un turno, aparecerá aquí detallado.
              </p>
            </div>
          ) : (
            <div className="bg-[#14161a] border border-gray-800 rounded-3xl overflow-hidden divide-y divide-gray-800/80">
              {auditLogs.map((log: AuditLogItem) => {
                const badgeColor =
                  log.action === "REACTIVATE_SESSION"
                    ? "bg-amber-500/20 text-amber-300 border-amber-500/30"
                    : log.action === "EDIT_PAYMENT_METHOD"
                    ? "bg-blue-500/20 text-blue-300 border-blue-500/30"
                    : log.action === "CANCEL_SESSION"
                    ? "bg-rose-500/20 text-rose-300 border-rose-500/30"
                    : log.action === "DELETE_SESSION"
                    ? "bg-red-500/20 text-red-400 border-red-500/30"
                    : log.action === "REOPEN_SHIFT"
                    ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/30"
                    : "bg-purple-500/20 text-purple-300 border-purple-500/30";

                const actionLabel =
                  log.action === "REACTIVATE_SESSION"
                    ? "Reactivación"
                    : log.action === "EDIT_PAYMENT_METHOD"
                    ? "Cambio de Pago"
                    : log.action === "CANCEL_SESSION"
                    ? "Venta Anulada"
                    : log.action === "DELETE_SESSION"
                    ? "Cuenta Eliminada"
                    : log.action === "REOPEN_SHIFT"
                    ? "Turno Reabierto"
                    : log.action === "CLEAR_HISTORY"
                    ? "Limpieza Historial"
                    : log.action;

                return (
                  <div
                    key={log.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-gray-900/30 transition-all text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`text-[9px] font-black px-2 py-0.5 rounded-full border ${badgeColor}`}
                        >
                          {actionLabel}
                        </span>
                        <span className="font-bold text-white text-xs">
                          {log.description}
                        </span>
                        <span className="text-[10px] text-gray-500">
                          🕒 {formatDateTime(log.createdAt)}
                        </span>
                      </div>
                      <p className="text-[11px] text-gray-300">
                        <strong className="text-gray-400">Justificación:</strong> &quot;{log.reason}&quot;
                      </p>
                      <p className="text-[10px] text-gray-500">
                        Aprobado por: <span className="font-semibold text-gray-300">{log.approvedBy}</span>
                        {log.targetType && (
                          <span className="ml-2 font-mono text-[9px] text-gray-600">
                            [{log.targetType}]
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
  );
}
