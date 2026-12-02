import { PrismaClient } from "@prisma/client";
import { parseSessionPayment } from "../src/lib/caja-helpers";

const prisma = new PrismaClient();

async function main() {
  const sessions = await prisma.tableSession.findMany({
    where: {
      status: "CLOSED",
      payment: null,
    },
    select: {
      id: true,
      total: true,
      closedBy: true,
    },
  });

  console.log(`Sesiones cerradas sin SessionPayment: ${sessions.length}`);
  let migrated = 0;

  for (const s of sessions) {
    const parsed = parseSessionPayment({ total: Number(s.total), closedBy: s.closedBy });
    await prisma.sessionPayment.upsert({
      where: { tableSessionId: s.id },
      update: {},
      create: {
        tableSessionId: s.id,
        method: parsed.method,
        cashAmount: parsed.cash,
        digitalAmount: parsed.digital,
        cardAmount: parsed.card,
      },
    });
    migrated++;
  }

  console.log(`Backfill completado. Registros migrados: ${migrated}`);
}

main()
  .catch((e) => {
    console.error("Error en backfill:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
