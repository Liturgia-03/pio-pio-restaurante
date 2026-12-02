# 🍗 Pío Pío - Asadero y Restaurante
## Sistema Integral de Carta Digital, Salón de Mesas, Barra Rápida y Caja

Aplicación web full-stack desarrollada para **Pío Pío Asadero y Restaurante** sobre **Next.js 16 + React 19 + TypeScript**, respaldada por **PostgreSQL (Supabase) + Prisma ORM** y almacenamiento multimedia en **Cloudinary**. Integra cuatro frentes operativos:

- **Carta Digital (`/menu`):** Menú QR mobile-first para comensales con pedidos en mesa o WhatsApp, estado de comanda en vivo y PWA dedicada.
- **App de Meseros (`/waiter`):** Plataforma táctil autenticada por PIN para tomar pedidos, confirmar órdenes QR, entregar rondas y solicitar cuentas.
- **Panel Operativo (`/admin/*`):** Control de salón y cobro de mesas (`/admin/tables`), Barra Rápida (`/admin/barra`), Caja & Contabilidad con liquidación y tirilla HD (`/admin/caja`), menú y QRs (`/admin/dishes`, `/admin/categories`, `/admin/promo-modal`, `/admin/qr`, `/admin/settings`).
- **Panel Ejecutivo del Dueño (`/admin/owner`):** Rol exclusivo `SUPER_ADMIN` con KPIs financieros en vivo, gestión de personal y bitácora de auditoría.

---

## 🚀 Inicio Rápido

### 1. Iniciar el Servidor de Desarrollo
```bash
npm run dev
```
- **Local:** [http://localhost:3000](http://localhost:3000)
- **Móvil en red Wi-Fi:** `http://<tu-ip-local>:3000`

### 2. Acceso al Panel Administrativo
- **URL:** [http://localhost:3000/admin/login](http://localhost:3000/admin/login)
- **Credenciales:** Configuradas mediante variables de entorno (`ADMIN_INITIAL_EMAIL` y `ADMIN_INITIAL_PASSWORD`) o desde el panel de Super Admin.

---

## 📋 Carta y Estructura Basada en las Fotos de Pío Pío

El menú digital ha sido configurado con las **10 categorías oficiales** (`prisma/seed.ts`), platos reales y precios vigentes de la carta:

1. **Especialidades de Pollo:**
   - *Pollo Asado:* Entero ($45.000) \| Medio ($25.000) \| Cuarto ($14.000)
   - *Pollo Apanado:* Entero ($46.000) \| Medio ($25.000) \| Cuarto ($15.000)
   - *Piezas Individuales:* Pechuga ($8.000) \| Contramuslo ($7.000) \| Muslo ($6.500) \| Ala ($5.500)
2. **Combos Crocantes (Pollo Apanado)** (con papas a la francesa y ensalada):
   - Combo Doble Presa Muslo y Contramuslo ($22.000) \| Combo Especial Crujiente Pechuga y Ala ($22.000)
   - Combo Suprema de Pechuga ($18.000) \| Combo Muslo / Contramuslo ($17.000) \| Combo Ala ($15.000)
3. **Combos Asados de la Casa** (con papas a la francesa y ensalada):
   - Combo Asado Tradicional ($22.000) \| Combo Asado Especial Pechuga y Ala ($22.000) \| Combo Cuarto de Pollo Asado ($22.000)
4. **Sopas, Arroces y Acompañamientos:**
   - Consomé de Menudencias ($10.000) \| Consomé de Pescado ($10.000) \| Cazuelita de Frijoles ($10.000)
   - Arroz Mixto ($9.000) \| Papas a la Francesa ($6.000) \| Ensalada Fresca ($6.000) \| Arroz Blanco ($3.000) \| *Arroz con Pollo* (disponibilidad configurable)
5. **Desayunos Tradicionales:**
   - Calentados con Chorizo / Carne / Huevos, Huevos con Salchicha y Arepa con Pajarilla (gestionados con switch de disponibilidad en `/admin/dishes`).
6. **Cortes y Asados a la Plancha** (con papas a la francesa, arepa con queso y ensalada):
   - Parrillada Mixta ($45.000) \| Punta de Anca ($33.000) \| Lomo de Cerdo ($33.000) \| Churrasco ($33.000) \| Filete de Pechuga ($28.000) \| Chuzo de Pollo ($25.000)
7. **Sabores de Nuestra Tierra (Platos Típicos):**
   - Trucha Dorada ($33.000) \| Tilapia Frita ($33.000) \| Bandeja Paisa Tradicional ($30.000)
   - *Cazuela Montañera, Sancocho de Res y Mondongo:* Marcados con switch de disponibilidad en `/admin/dishes`.
8. **Bandejas Completas** (con arroz, frijol, tajada de maduro, ensalada, limonada y consomé):
   - Bandeja Cuarto Apanado ($25.000) \| Bandeja Cuarto Asado ($25.000) \| Bandeja Lomo de Cerdo / Res / Chicharrón ($20.000)
9. **Menú Infantil:**
   - Salchipapas Clásicas ($15.000) \| *Nuggets de Pollo* (disponibilidad configurable)
10. **Bebidas Refrescantes:**
    - Gaseosa Mega ($15.000) \| Gaseosa 1.5L ($8.000) \| Milo ($8.000) \| Jugos en Leche ($8.000) \| Jugos en Agua ($7.000) \| Gaseosa Personal ($4.000) \| Jugo del Día ($1.500) \| *Limonadas y Michelada* (disponibilidad configurable).

---

## 💡 Ventajas Clave sobre la Carta Física de Papel

| Problema en la Carta Física | Solución en la Carta Digital Pío Pío |
| :--- | :--- |
| **Platos agotados con cinta adhesiva y tachones con "X"** (ej. Mondongo, Cazuela, Nuggets, Limonadas) | El cocinero o administrador toca el interruptor en `/admin/dishes` y el plato se desatura discretamente con aviso *"Agotado por hoy"*, sin dañar la imagen del restaurante. |
| **Cambios de precios con stickers pegados encima** | Se modifican al instante en segundos desde el celular del administrador. |
| **Promociones o plato del día invisibles** | **Modal Promocional Flotante** automático al abrir el menú en mesa ("Especial Pío Pío de Hoy"). |
| **Mesas sin carta o cartas desgastadas** | **Generador de QR para Mesas (`/admin/qr`)** que permite imprimir elegantes tarjetas acrílicas para cada mesa (`Mesa #01`, `Mesa #02`, etc.). |
| **Fotos genéricas o sin fotos** | Soporte para subir fotos reales tomadas directamente desde la cámara del celular del staff a través de `/api/upload`. |

---

## 🛠️ Comandos de Mantenimiento

| Comando | Acción |
| :--- | :--- |
| `npm run dev` | Inicia el servidor de desarrollo en Turbopack |
| `npm run build` | Compila y optimiza la aplicación para producción |
| `npm run lint` | Ejecuta validación estática con ESLint |
| `npm run typecheck` | Verifica tipado estricto con TypeScript (`tsc --noEmit`) |
| `npx prisma migrate deploy` | Aplica migraciones pendientes en PostgreSQL |
| `npm run db:seed` | Restaura el menú completo oficial de Pío Pío con precios actualizados |
| `npm run db:studio` | Abre el gestor visual de la base de datos |

---

## 📚 Documentación y Bitácora del Proyecto

1. **[DOCUMENTO_DE_SEGUIMIENTO.md](./DOCUMENTO_DE_SEGUIMIENTO.md)**: Bitácora viva y registro maestro de seguimiento continuo del proyecto con el historial de requerimientos, soluciones implementadas, inventario de componentes y protocolo de continuidad para sesiones futuras.
2. **[documentacion_tecnica_menu_y_dashboard.md](./documentacion_tecnica_menu_y_dashboard.md)**: Arquitectura técnica detallada, esquemas de base de datos y contratos de endpoints REST.

