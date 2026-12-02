"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error("Error crítico global:", error);
  }, [error]);

  return (
    <html lang="es" className="dark">
      <body className="min-h-screen bg-[#0f1115] text-gray-100 flex items-center justify-center p-4 font-sans antialiased">
        <div className="w-full max-w-md bg-[#181b20] border border-red-500/30 rounded-3xl p-6 sm:p-8 text-center space-y-5 shadow-2xl">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-red-500/15 border border-red-500/30 flex items-center justify-center text-3xl">
            ⚠️
          </div>
          <div className="space-y-2">
            <h1 className="text-lg font-black text-white">
              Ocurrió un error inesperado
            </h1>
            <p className="text-xs text-gray-400 leading-relaxed">
              El sistema detectó una falla temporal. Tus datos están seguros en el servidor. Intenta recargar la vista.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => retry()}
              className="flex-1 py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black text-xs transition-colors"
            >
              Reintentar
            </button>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a
              href="/"
              className="flex-1 py-3 px-4 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-200 font-bold text-xs transition-colors flex items-center justify-center"
            >
              Ir al Inicio
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}
