import { NextResponse } from "next/server";
import { getStaffSession } from "@/lib/auth";
import { getTablesOverviewState } from "@/services/tables.service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const staff = await getStaffSession();
    if (!staff) {
      return NextResponse.json({ success: false, message: "No autorizado" }, { status: 401 });
    }

    const data = await getTablesOverviewState();
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error("Error al obtener mesas:", error);
    return NextResponse.json(
      { success: false, message: "Error al obtener estado de mesas" },
      { status: 500 }
    );
  }
}
