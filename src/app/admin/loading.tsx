import { Loader2 } from "lucide-react";

export default function AdminLoading() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-gray-400">
      <Loader2 className="w-7 h-7 animate-spin text-amber-500" />
      <span className="text-xs font-bold text-gray-400">
        Cargando módulo administrativo...
      </span>
    </div>
  );
}
