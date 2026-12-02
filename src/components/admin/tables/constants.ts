export interface MenuItem {
  id: string;
  name: string;
  description?: string;
  imageUrl?: string;
  basePrice: number;
  discountPrice?: number | null;
  badge?: string | null;
  isAvailable: boolean;
  categoryId: string;
  portions?: { id: string; label: string; price: number }[];
}

export interface MenuCategory {
  id: string;
  name: string;
  dishes: MenuItem[];
}

export interface StagedOrderItem {
  dishId: string;
  dishName: string;
  portionLabel?: string;
  unitPrice: number;
  quantity: number;
  notes: string;
}

export type TableFilter =
  | "all"
  | "free"
  | "pending"
  | "open"
  | "billRequested"
  | "pendingDelivery";

export interface TablesAuthModalConfig {
  isOpen: boolean;
  title: string;
  description: string;
  actionType:
    | "REACTIVATE_SESSION"
    | "EDIT_PAYMENT_METHOD"
    | "CANCEL_SESSION"
    | "DELETE_SESSION"
    | "REOPEN_SHIFT"
    | "CLEAR_HISTORY";
  payload: Record<string, unknown>;
  confirmButtonText?: string;
  confirmButtonColor?: "amber" | "rose" | "emerald" | "blue";
  detailsBadge?: string;
}

export const TABLE_ACTIVE_BILLS = [100000, 50000, 20000, 10000, 5000, 2000];

export const TABLE_BILL_CONFIG: Record<
  number,
  {
    bg: string;
    border: string;
    text: string;
    badgeBg: string;
    badgeColor: string;
    emoji: string;
    dotColor: string;
  }
> = {
  100000: {
    bg: "bg-[#141624]",
    border: "border-indigo-500/40 hover:border-indigo-400",
    text: "text-indigo-200",
    badgeBg: "bg-indigo-950",
    badgeColor: "text-indigo-200 border-indigo-500",
    emoji: "🟣",
    dotColor: "bg-purple-500",
  },
  50000: {
    bg: "bg-[#0f1f1a]",
    border: "border-emerald-500/40 hover:border-emerald-400",
    text: "text-emerald-200",
    badgeBg: "bg-emerald-950",
    badgeColor: "text-emerald-200 border-emerald-500",
    emoji: "🟢",
    dotColor: "bg-emerald-500",
  },
  20000: {
    bg: "bg-[#24170f]",
    border: "border-orange-500/40 hover:border-orange-400",
    text: "text-orange-200",
    badgeBg: "bg-orange-950",
    badgeColor: "text-orange-200 border-orange-500",
    emoji: "🟠",
    dotColor: "bg-orange-500",
  },
  10000: {
    bg: "bg-[#0e1d26]",
    border: "border-cyan-500/40 hover:border-cyan-400",
    text: "text-cyan-200",
    badgeBg: "bg-cyan-950",
    badgeColor: "text-cyan-200 border-cyan-500",
    emoji: "🔵",
    dotColor: "bg-cyan-500",
  },
  5000: {
    bg: "bg-[#211a10]",
    border: "border-amber-600/40 hover:border-amber-400",
    text: "text-amber-200",
    badgeBg: "bg-amber-950",
    badgeColor: "text-amber-200 border-amber-600",
    emoji: "🟤",
    dotColor: "bg-amber-600",
  },
  2000: {
    bg: "bg-[#181a20]",
    border: "border-gray-600/40 hover:border-gray-400",
    text: "text-gray-200",
    badgeBg: "bg-gray-900",
    badgeColor: "text-gray-200 border-gray-600",
    emoji: "🔘",
    dotColor: "bg-gray-400",
  },
  1000: {
    bg: "bg-[#14161a]",
    border: "border-gray-700/40 hover:border-gray-500",
    text: "text-gray-300",
    badgeBg: "bg-gray-900",
    badgeColor: "text-gray-300 border-gray-700",
    emoji: "🪙",
    dotColor: "bg-gray-500",
  },
};
