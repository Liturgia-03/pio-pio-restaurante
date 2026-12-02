export interface ExpenseItem {
  id: string;
  category: string;
  description: string;
  amount: number;
  paymentMethod: "CASH" | "TRANSFER" | string;
  responsible?: string | null;
  receiptNumber?: string | null;
  date: string;
  cashShiftId?: string | null;
  cashShift?: {
    id: string;
    status: string;
    openedBy: string;
  } | null;
}

export interface LiveShiftSessionItem {
  id: string;
  dishName: string;
  portionLabel?: string | null;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface LiveShiftSession {
  id: string;
  tableNumber: string;
  total: number;
  closedAt: string | null;
  closedBy?: string | null;
  payment?: {
    method: string;
    cashAmount: number | string;
    digitalAmount: number | string;
    cardAmount: number | string;
  } | null;
  items?: LiveShiftSessionItem[];
}

export interface CashShiftData {
  id: string;
  status: string;
  openedAt: string;
  closedAt?: string | null;
  openedBy: string;
  closedBy?: string | null;
  initialCash: number;
  expectedCash?: number | null;
  actualCash?: number | null;
  difference?: number | null;
  baseLeftForNext?: number | null;
  withdrawnCash?: number | null;
  totalSalesCash: number;
  totalSalesDigital: number;
  totalSalesCard: number;
  totalExpensesCash: number;
  totalExpensesDigital: number;
  totalSales: number;
  totalExpenses: number;
  netProfit: number;
  notes?: string | null;
  expenses?: ExpenseItem[];
  _count?: { expenses: number };
}

export interface LiveShiftData {
  salesCash: number;
  salesDigital: number;
  salesCard: number;
  totalSales: number;
  salesCount: number;
  salesMesas: number;
  salesBarra: number;
  expensesCash: number;
  expensesDigital: number;
  totalExpenses: number;
  expensesCount: number;
  initialCash: number;
  expectedCash: number;
  netProfit: number;
  recentSessions: LiveShiftSession[];
  recentExpenses: ExpenseItem[];
}

export interface InterShiftSummary {
  lastClosedShiftId: string | null;
  lastClosedAt: string | null;
  lastClosedBy: string | null;
  baseLeft: number;
  interSalesCash: number;
  interSalesDigital: number;
  interSalesTotal: number;
  interSalesCount: number;
  interExpensesCash: number;
  interExpensesDigital: number;
  interExpensesTotal: number;
  interExpensesCount: number;
  suggestedInitialCash: number;
}

export interface ReportData {
  period: string;
  periodLabel: string;
  startDate: string;
  endDate: string;
  summary: {
    totalSales: number;
    totalExpenses: number;
    netProfit: number;
    averageTicket: number;
    ordersCount: number;
    expensesCount: number;
    shiftsCount: number;
  };
  salesBreakdown: {
    cash: number;
    digital: number;
    card: number;
    mesas: number;
    barra: number;
  };
  expensesBreakdown: {
    cash: number;
    digital: number;
    byCategory: { category: string; label: string; amount: number; count: number }[];
  };
  topDishes: { name: string; quantity: number; revenue: number }[];
  recentShifts: CashShiftData[];
  recentExpenses: ExpenseItem[];
}

export interface AuditLogItem {
  id: string;
  action: string;
  description: string;
  reason?: string | null;
  approvedBy?: string | null;
  targetId?: string | null;
  targetType?: string | null;
  previousData?: string | null;
  newData?: string | null;
  createdAt: string;
}

export interface CajaAuthModalConfig {
  isOpen: boolean;
  title: string;
  description: string;
  actionType: "REOPEN_SHIFT" | "CLEAR_HISTORY";
  payload: Record<string, unknown>;
  confirmButtonText: string;
  confirmButtonColor: "amber" | "rose" | "emerald" | "blue";
  detailsBadge?: string;
}

export type CajaTab = "shift" | "expenses" | "reports" | "audit";
export type AccountingPeriod = "day" | "week" | "month" | "year" | "custom";
