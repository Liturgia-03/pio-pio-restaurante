-- Limpieza preventiva de referencias huérfanas antes de crear llaves foráneas
UPDATE "promotional_modals"
SET "targetDishId" = NULL
WHERE "targetDishId" IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM "dishes" d WHERE d."id" = "promotional_modals"."targetDishId");

UPDATE "order_items"
SET "dishId" = NULL
WHERE "dishId" IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM "dishes" d WHERE d."id" = "order_items"."dishId");

-- AlterTable
ALTER TABLE "order_items" ADD COLUMN "isSystemNotification" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "table_sessions" ADD COLUMN "cashShiftId" TEXT,
ADD COLUMN "paidAt" TIMESTAMP(3);

-- Marcar notificaciones existentes de llamado de mesero
UPDATE "order_items"
SET "isSystemNotification" = true
WHERE "dishName" LIKE '🔔 Llamado de Mesero%';

-- Backfill de paidAt para sesiones ya cerradas o con pago registrado
UPDATE "table_sessions" ts
SET "paidAt" = COALESCE(ts."closedAt", ts."updatedAt")
WHERE ts."status" = 'CLOSED' AND ts."paidAt" IS NULL;

UPDATE "table_sessions" ts
SET "paidAt" = COALESCE(sp."createdAt", ts."createdAt")
FROM "session_payments" sp
WHERE sp."tableSessionId" = ts."id" AND ts."paidAt" IS NULL;

-- Backfill de cashShiftId vinculando pagos históricos al turno correspondiente
UPDATE "table_sessions" ts
SET "cashShiftId" = (
  SELECT cs."id"
  FROM "cash_shifts" cs
  WHERE ts."paidAt" >= cs."openedAt"
    AND (cs."closedAt" IS NULL OR ts."paidAt" <= cs."closedAt")
  ORDER BY cs."openedAt" DESC
  LIMIT 1
)
WHERE ts."paidAt" IS NOT NULL
  AND ts."status" <> 'CANCELLED'
  AND ts."cashShiftId" IS NULL;

-- CreateIndex
CREATE INDEX "order_items_dishId_idx" ON "order_items"("dishId");

-- CreateIndex
CREATE INDEX "order_items_tableSessionId_status_deliveredAt_idx" ON "order_items"("tableSessionId", "status", "deliveredAt");

-- CreateIndex
CREATE INDEX "table_sessions_createdAt_idx" ON "table_sessions"("createdAt");

-- CreateIndex
CREATE INDEX "table_sessions_tableNumber_createdAt_idx" ON "table_sessions"("tableNumber", "createdAt");

-- CreateIndex
CREATE INDEX "table_sessions_cashShiftId_idx" ON "table_sessions"("cashShiftId");

-- CreateIndex
CREATE INDEX "table_sessions_paidAt_idx" ON "table_sessions"("paidAt");

-- AddForeignKey
ALTER TABLE "promotional_modals" ADD CONSTRAINT "promotional_modals_targetDishId_fkey" FOREIGN KEY ("targetDishId") REFERENCES "dishes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "table_sessions" ADD CONSTRAINT "table_sessions_cashShiftId_fkey" FOREIGN KEY ("cashShiftId") REFERENCES "cash_shifts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_dishId_fkey" FOREIGN KEY ("dishId") REFERENCES "dishes"("id") ON DELETE SET NULL ON UPDATE CASCADE;
