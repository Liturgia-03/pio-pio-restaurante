import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { checkoutTableSession } from "@/services/tables.service";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  try {
    const authUser = await getSessionUser();
    if (!authUser || (authUser.role !== "ADMIN" && authUser.role !== "SUPER_ADMIN")) {
      return NextResponse.json(
        { success: false, message: "No autorizado para cobrar mesas" },
        { status: 401 }
      );
    }

    const { sessionId } = await params;
    const body = await request.json().catch(() => ({}));
    const {
      closedBy,
      paymentMethod = "CASH",
      cashPaidAmount,
      cashChange,
      mixedCash,
      mixedTransfer,
    } = body;

    const actorName = String(closedBy || authUser.name || "Admin en Caja").trim();

    const result = await checkoutTableSession({
      sessionId,
      actorName,
      paymentMethod,
      cashPaidAmount,
      cashChange,
      mixedCash,
      mixedTransfer,
    });

    if ("error" in result) {
      return NextResponse.json({ success: false, message: result.error }, { status: result.status });
    }

    return NextResponse.json({
      success: true,
      message: `¡Mesa #${result.data.tableNumber} cobrada y liberada con éxito (${result.data.paymentDesc})!`,
      data: {
        tableNumber: result.data.tableNumber,
        total: result.data.total,
        closedAt: result.data.closedAt,
        closedBy: result.data.closedBy,
      },
    });
  } catch (error) {
    console.error("Error al cobrar y liberar mesa:", error);
    return NextResponse.json(
      { success: false, message: "Error al cobrar y liberar la mesa" },
      { status: 500 }
    );
  }
}
