import { Loader2 } from "lucide-react";

export default function AppLoading() {
  return (
    <div className="min-h-screen bg-[#0f1115] flex flex-col items-center justify-center gap-3 text-gray-400 p-4">
      <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
      <span className="text-xs font-bold tracking-wide text-gray-400">
        Cargando Pío Pío...
      </span>
    </div>
  );
}
