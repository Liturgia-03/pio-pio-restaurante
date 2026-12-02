import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { generateAccountingReport } from "@/services/caja.service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const authUser = await getSessionUser();
    if (!authUser || (authUser.role !== "ADMIN" && authUser.role !== "SUPER_ADMIN")) {
      return NextResponse.json({ success: false, message: "No autorizado" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const data = await generateAccountingReport({
      period: searchParams.get("period") || "day",
      targetDateStr: searchParams.get("date"),
      startParam: searchParams.get("startDate"),
      endParam: searchParams.get("endDate"),
    });

    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error("Error al generar reporte contable:", error);
    return NextResponse.json(
      { success: false, message: "Error al generar reporte contable" },
      { status: 500 }
    );
  }
}
