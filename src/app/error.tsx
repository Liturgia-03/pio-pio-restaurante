"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw, Home } from "lucide-react";

export default function AppError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error("Error en segmento raíz:", error);
  }, [error]);

  return (
    <div className="min-h-screen bg-[#0f1115] text-gray-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#181b20] border border-amber-500/30 rounded-3xl p-6 sm:p-8 text-center space-y-5 shadow-2xl">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
          <AlertTriangle className="w-7 h-7" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-base font-black text-white">
            No pudimos cargar esta pantalla
          </h2>
          <p className="text-xs text-gray-400 leading-relaxed">
            Se produjo un problema inesperado al renderizar la vista. Puedes reintentar ahora mismo sin perder tu sesión.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => retry()}
            className="flex-1 py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black text-xs flex items-center justify-center gap-2 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reintentar</span>
          </button>
          <Link
            href="/menu"
            className="flex-1 py-3 px-4 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-200 font-bold text-xs flex items-center justify-center gap-2 transition-colors"
          >
            <Home className="w-4 h-4" />
            <span>Ir a la Carta</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
