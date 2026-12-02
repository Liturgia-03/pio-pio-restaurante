-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "TableStatus" AS ENUM ('OPEN', 'PENDING_CONFIRMATION', 'BILL_REQUESTED', 'CLOSED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "ItemSource" AS ENUM ('CUSTOMER_QR', 'WAITER', 'ADMIN_CASHIER');

-- CreateEnum
CREATE TYPE "ItemStatus" AS ENUM ('PENDING_CONFIRMATION', 'CONFIRMED', 'CANCELLED');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'ADMIN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "categories" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "iconName" TEXT,
    "imageUrl" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dishes" (
    "id" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "basePrice" DECIMAL(12,2) NOT NULL,
    "discountPrice" DECIMAL(12,2),
    "imageUrl" TEXT NOT NULL,
    "imagePublicId" TEXT,
    "isAvailable" BOOLEAN NOT NULL DEFAULT true,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "badge" TEXT NOT NULL DEFAULT 'NONE',
    "preparationTime" INTEGER,
    "servings" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "dishes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dish_portions" (
    "id" TEXT NOT NULL,
    "dishId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "price" DECIMAL(12,2) NOT NULL,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "dish_portions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "promotional_modals" (
    "id" TEXT NOT NULL,
    "welcomeBadge" TEXT DEFAULT 'El Sabor Que Nos Une',
    "welcomeTitle" TEXT DEFAULT '¡Bienvenidos a Pío Pío!',
    "welcomeSubtitle" TEXT DEFAULT 'Asadero & Restaurante Tradicional',
    "welcomeDescription" TEXT DEFAULT 'Disfruta de nuestros auténticos pollos asados al carbón y apanados crocantes, jugosos cortes a la brasa y las recetas típicas más queridas de nuestra tierra.',
    "welcomeButtonText" TEXT DEFAULT 'Ver Oferta Especial de Hoy',
    "welcomeTag1" TEXT DEFAULT 'Pollos',
    "welcomeTag1Sub" TEXT DEFAULT 'Asado & Broaster',
    "welcomeTag2" TEXT DEFAULT 'Parrilla',
    "welcomeTag2Sub" TEXT DEFAULT 'A la Brasa',
    "welcomeTag3" TEXT DEFAULT 'Típicos',
    "welcomeTag3Sub" TEXT DEFAULT 'Bandejas & Sopas',
    "title" TEXT NOT NULL,
    "subtitle" TEXT,
    "description" TEXT NOT NULL,
    "imageUrl" TEXT NOT NULL,
    "imagePublicId" TEXT,
    "badgeText" TEXT,
    "regularPrice" DECIMAL(12,2),
    "promoPrice" DECIMAL(12,2),
    "ctaText" TEXT NOT NULL DEFAULT 'Ver en el Menú',
    "targetDishId" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "autoShowDelayMs" INTEGER NOT NULL DEFAULT 0,
    "showOncePerSession" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "promotional_modals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "restaurant_settings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "name" TEXT NOT NULL DEFAULT 'Pío Pío - Asadero y Restaurante',
    "whatsapp" TEXT NOT NULL DEFAULT '573001234567',
    "phone" TEXT DEFAULT '573001234567',
    "address" TEXT NOT NULL DEFAULT 'Carrera Principal con Calle 10, Centro',
    "schedule" TEXT NOT NULL DEFAULT 'Lunes a Domingo: 10:00 AM a 9:00 PM',
    "wifiSsid" TEXT DEFAULT 'PioPio-Clientes',
    "wifiPassword" TEXT DEFAULT 'Parrilla2026*',
    "logoUrl" TEXT DEFAULT '/logo-pio-pio.png',
    "headerImages" TEXT DEFAULT '[]',
    "headerTagline" TEXT DEFAULT 'Asadero & Restaurante Tradicional',
    "headerDescription" TEXT DEFAULT 'El auténtico sabor a la brasa, broaster y platos típicos',
    "facebookUrl" TEXT DEFAULT '',
    "instagramUrl" TEXT DEFAULT '',
    "websiteUrl" TEXT DEFAULT '',
    "totalTables" INTEGER NOT NULL DEFAULT 15,
    "adminPin" TEXT DEFAULT '1234',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "restaurant_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "restaurant_tables" (
    "id" TEXT NOT NULL,
    "number" TEXT NOT NULL,
    "label" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "restaurant_tables_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "waiters" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "pin" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "waiters_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "table_sessions" (
    "id" TEXT NOT NULL,
    "tableNumber" TEXT NOT NULL,
    "status" "TableStatus" NOT NULL DEFAULT 'OPEN',
    "waiterId" TEXT,
    "total" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "deliveredAt" TIMESTAMP(3),
    "closedAt" TIMESTAMP(3),
    "closedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "table_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "session_payments" (
    "id" TEXT NOT NULL,
    "tableSessionId" TEXT NOT NULL,
    "method" TEXT NOT NULL,
    "cashAmount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "digitalAmount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "cardAmount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "cashPaid" DECIMAL(12,2),
    "cashChange" DECIMAL(12,2),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "session_payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_items" (
    "id" TEXT NOT NULL,
    "tableSessionId" TEXT NOT NULL,
    "dishId" TEXT,
    "dishName" TEXT NOT NULL,
    "portionLabel" TEXT,
    "unitPrice" DECIMAL(12,2) NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "subtotal" DECIMAL(12,2) NOT NULL,
    "notes" TEXT,
    "addedBy" "ItemSource" NOT NULL,
    "addedByName" TEXT,
    "round" INTEGER NOT NULL DEFAULT 1,
    "status" "ItemStatus" NOT NULL DEFAULT 'CONFIRMED',
    "cancelledReason" TEXT,
    "deliveredAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "order_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cash_shifts" (
    "id" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "openedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closedAt" TIMESTAMP(3),
    "openedBy" TEXT NOT NULL DEFAULT 'Admin en Caja',
    "closedBy" TEXT,
    "initialCash" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "expectedCash" DECIMAL(12,2),
    "actualCash" DECIMAL(12,2),
    "difference" DECIMAL(12,2),
    "baseLeftForNext" DECIMAL(12,2) DEFAULT 0,
    "withdrawnCash" DECIMAL(12,2) DEFAULT 0,
    "totalSalesCash" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "totalSalesDigital" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "totalSalesCard" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "totalExpensesCash" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "totalExpensesDigital" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "totalSales" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "totalExpenses" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "netProfit" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cash_shifts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "expenses" (
    "id" TEXT NOT NULL,
    "cashShiftId" TEXT,
    "category" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "paymentMethod" TEXT NOT NULL DEFAULT 'CASH',
    "responsible" TEXT,
    "receiptNumber" TEXT,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "expenses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "approvedBy" TEXT NOT NULL DEFAULT 'Admin',
    "targetId" TEXT,
    "targetType" TEXT,
    "previousData" TEXT,
    "newData" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "barra_configs" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "activeBills" JSONB NOT NULL DEFAULT '[100000,50000,20000,10000,5000,2000]',
    "paymentMethods" JSONB NOT NULL DEFAULT '{"cash":true,"nequi":true,"daviplata":true,"card":true,"mixed":true}',
    "favoriteDishNames" JSONB NOT NULL DEFAULT '[]',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "barra_configs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "categories_slug_key" ON "categories"("slug");

-- CreateIndex
CREATE INDEX "categories_sortOrder_idx" ON "categories"("sortOrder");

-- CreateIndex
CREATE INDEX "categories_isActive_idx" ON "categories"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "dishes_slug_key" ON "dishes"("slug");

-- CreateIndex
CREATE INDEX "dishes_categoryId_idx" ON "dishes"("categoryId");

-- CreateIndex
CREATE INDEX "dishes_isAvailable_idx" ON "dishes"("isAvailable");

-- CreateIndex
CREATE INDEX "dishes_sortOrder_idx" ON "dishes"("sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "restaurant_tables_number_key" ON "restaurant_tables"("number");

-- CreateIndex
CREATE INDEX "table_sessions_status_idx" ON "table_sessions"("status");

-- CreateIndex
CREATE INDEX "table_sessions_tableNumber_status_idx" ON "table_sessions"("tableNumber", "status");

-- CreateIndex
CREATE INDEX "table_sessions_closedAt_idx" ON "table_sessions"("closedAt");

-- CreateIndex
CREATE UNIQUE INDEX "session_payments_tableSessionId_key" ON "session_payments"("tableSessionId");

-- CreateIndex
CREATE INDEX "session_payments_method_idx" ON "session_payments"("method");

-- CreateIndex
CREATE INDEX "order_items_tableSessionId_idx" ON "order_items"("tableSessionId");

-- CreateIndex
CREATE INDEX "cash_shifts_status_idx" ON "cash_shifts"("status");

-- CreateIndex
CREATE INDEX "cash_shifts_openedAt_idx" ON "cash_shifts"("openedAt");

-- CreateIndex
CREATE INDEX "expenses_cashShiftId_idx" ON "expenses"("cashShiftId");

-- CreateIndex
CREATE INDEX "expenses_date_idx" ON "expenses"("date");

-- CreateIndex
CREATE INDEX "expenses_category_idx" ON "expenses"("category");

-- CreateIndex
CREATE INDEX "audit_logs_action_idx" ON "audit_logs"("action");

-- CreateIndex
CREATE INDEX "audit_logs_createdAt_idx" ON "audit_logs"("createdAt");

-- AddForeignKey
ALTER TABLE "dishes" ADD CONSTRAINT "dishes_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dish_portions" ADD CONSTRAINT "dish_portions_dishId_fkey" FOREIGN KEY ("dishId") REFERENCES "dishes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "table_sessions" ADD CONSTRAINT "table_sessions_waiterId_fkey" FOREIGN KEY ("waiterId") REFERENCES "waiters"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "session_payments" ADD CONSTRAINT "session_payments_tableSessionId_fkey" FOREIGN KEY ("tableSessionId") REFERENCES "table_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_tableSessionId_fkey" FOREIGN KEY ("tableSessionId") REFERENCES "table_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_cashShiftId_fkey" FOREIGN KEY ("cashShiftId") REFERENCES "cash_shifts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

