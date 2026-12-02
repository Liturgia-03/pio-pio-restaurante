"use client";

import { Plus, Trash2, Edit2 } from "lucide-react";
import type { WaiterItem } from "@/types";

interface TablesWaitersTabProps {
  waiters: WaiterItem[];
  onOpenNewWaiter: () => void;
  onEditWaiter: (waiter: WaiterItem) => void;
  onToggleWaiterStatus: (waiterId: string, currentActive: boolean) => void;
  onDeleteWaiter: (waiter: WaiterItem) => void;
}

export function TablesWaitersTab({
  waiters,
  onOpenNewWaiter,
  onEditWaiter,
  onToggleWaiterStatus,
  onDeleteWaiter,
}: TablesWaitersTabProps) {
  return (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-black text-white">
              Equipo de Meseros ({waiters.length})
            </h2>
            <button
              type="button"
              onClick={() => onOpenNewWaiter()}
              className="py-2.5 px-4 bg-amber-500 hover:bg-amber-600 text-black font-extrabold text-xs rounded-xl shadow-md flex items-center gap-1.5 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Nuevo Mesero</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {waiters.map((w) => (
              <div
                key={w.id}
                className="p-4 bg-[#14161a] border border-gray-800 rounded-2xl flex items-center justify-between"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-white text-sm">
                      {w.name}
                    </span>
                    <span
                      className={`text-[9px] font-black px-1.5 py-0.5 rounded-full ${
                        w.isActive
                          ? "bg-emerald-950 text-emerald-300 border border-emerald-800"
                          : "bg-red-950 text-red-300 border border-red-800"
                      }`}
                    >
                      {w.isActive ? "ACTIVO" : "INACTIVO"}
                    </span>
                  </div>
                  <span className="text-xs text-gray-400 block">
                    PIN: <span className="font-mono text-amber-400 font-bold">•••• (Cifrado)</span>
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onToggleWaiterStatus(w.id, w.isActive)}
                    className={`text-xs font-bold px-2.5 py-1.5 rounded-xl border transition-all ${
                      w.isActive
                        ? "bg-gray-800/60 hover:bg-gray-700/60 border-gray-700 text-gray-300"
                        : "bg-emerald-950/30 hover:bg-emerald-900/50 border-emerald-800/40 text-emerald-300"
                    }`}
                  >
                    {w.isActive ? "Desactivar" : "Activar"}
                  </button>

                  <button
                    type="button"
                    onClick={() => onEditWaiter(w)}
                    title="Editar datos del mesero"
                    className="p-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white transition-all active:scale-90"
                  >
                    <Edit2 className="w-3.5 h-3.5 text-amber-400" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteWaiter(w)}
                    title="Eliminar mesero permanentemente"
                    className="p-2 rounded-xl bg-red-950/40 hover:bg-red-900/60 border border-red-800/40 text-red-400 transition-all active:scale-90"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
  );
}
