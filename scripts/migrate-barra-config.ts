import { PrismaClient } from "@prisma/client";
import fs from "fs";
import path from "path";

const prisma = new PrismaClient();

async function main() {
  const filePath = path.join(process.cwd(), "prisma", "barra-config.json");
  if (!fs.existsSync(filePath)) {
    console.log("No existe prisma/barra-config.json; nada que migrar.");
    return;
  }

  const raw = JSON.parse(fs.readFileSync(filePath, "utf-8"));
  await prisma.barraConfig.upsert({
    where: { id: "default" },
    update: {
      activeBills: raw.activeBills || [100000, 50000, 20000, 10000, 5000, 2000],
      paymentMethods: raw.paymentMethods || {
        cash: true,
        nequi: true,
        daviplata: true,
        card: true,
        mixed: true,
      },
      favoriteDishNames: raw.favoriteDishNames || [],
    },
    create: {
      id: "default",
      activeBills: raw.activeBills || [100000, 50000, 20000, 10000, 5000, 2000],
      paymentMethods: raw.paymentMethods || {
        cash: true,
        nequi: true,
        daviplata: true,
        card: true,
        mixed: true,
      },
      favoriteDishNames: raw.favoriteDishNames || [],
    },
  });

  console.log("Configuración de barra migrada a PostgreSQL (barra_configs) con éxito.");
}

main()
  .catch((e) => {
    console.error("Error migrando barra-config:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
