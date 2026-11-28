# Dcompras: guía del proyecto para Claude

Dcompras (https://www.dcompras.shop) es una plataforma boliviana de e-commerce para quienes venden por
redes sociales: cada vendedor tiene su tienda con un link, el comprador ve precios, paga con QR desde
cualquier banco y sigue su pedido. Primera ciudad: **Tarija**. Todo el producto está en **español de
Bolivia** (textos, comentarios del código y mensajes de commit).

Responde siempre en español, con lenguaje simple: quien consulta no es programador.

## Stack

- Next.js 14 (App Router) + React 18 + TypeScript + Tailwind + framer-motion.
- Postgres en Supabase con `postgres.js` (sin ORM). El esquema se crea/actualiza solo al arrancar:
  `lib/db.ts` (`CREATE TABLE IF NOT EXISTS` / `ADD COLUMN IF NOT EXISTS`). Toda tabla nueva va con RLS
  activado (ver la lista al final de `lib/db.ts`).
- Supabase Auth (email + contraseña) para vendedores, compradores y admin.
- Deploy: Vercel publica solo al hacer push a `main`. CI en GitHub Actions (`.github/workflows/ci.yml`).
- Tests: `npm test` (vitest, carpeta `tests/`). Tipos: `npm run typecheck`.

## Mapa del código

| Dónde | Qué |
|---|---|
| `app/page.tsx` + `components/landing/` | Landing (con los anuncios en video de `public/video/`) |
| `app/[slug]/` | Tienda pública: catálogo, producto, carrito, checkout, seguimiento del pedido |
| `app/admin/[slug]/` + `components/admin/` | Panel del vendedor (productos, pedidos, billetera, diseño) |
| `app/plataforma/` + `components/platform/` | Panel del admin de Dcompras (solicitudes, tiendas, liquidaciones, Puntos Dcompras, reportes) |
| `app/punto/` + `components/pickup/` | Panel del encargado del Punto Dcompras |
| `app/api/` | Rutas API |
| `lib/repo.ts` | Acceso a datos (tiendas, productos, pedidos) |
| `lib/auth.ts` | Quién puede entrar a cada panel |
| `lib/commission.ts` | El "Pago verificado" (2%) |
| `lib/pickup.ts`, `lib/pickupRules.ts` | Punto Dcompras (datos y reglas puras) |
| `lib/infinityPayments.ts`, `lib/sip.ts` | Cobro con QR automático |
| `scripts/comercial/` | Cómo se arman los anuncios en video (ver `docs/comercial-guion-grabacion.md`) |

## Decisiones de producto (respetarlas)

- **Sin freemium ni planes pagos** por ahora.
- La tarifa de **2%** se llama **"Pago verificado"** (nunca "comisión" en textos para el cliente). Por defecto lo paga
  el comprador; el vendedor puede asumirlo y gana el sello "Sin recargos".
- Plazo de liquidación al vendedor: "1 a 2 días hábiles" (pendiente de confirmar por el equipo).
- **Punto Dcompras**: local físico donde el vendedor deja el paquete y el comprador lo retira.
  - Cada pedido tiene un ticket con QR (token propio, no el id del pedido). El encargado lo escanea al
    recibir (foto obligatoria) y al entregar (código de 4 dígitos del comprador o su QR de retiro).
  - Al recibir, el encargado le manda al comprador su ticket de retiro por WhatsApp
    (`/[tienda]/pedido/[id]/retiro`).
  - En el punto solo se cobra el servicio de retiro (y custodia si se pasa el plazo), nunca el producto.
  - El admin ve ganancias, problemas y paquetes en `/plataforma?seccion=puntos`.
  - Demostración con datos de ejemplo: `/punto/demo` (vistas `?vista=admin` y `?vista=ticket`).
  - Acceso temporal compartido al panel en `/punto/entrar` (`lib/puntoSession.ts`); se apaga con la
    variable `PUNTO_SHARED_LOGIN=off` cuando el encargado tenga su cuenta.
- Explicar y esperar aprobación antes de cambios grandes de producto.

## Reglas de trabajo

- **Nunca** escribir claves, contraseñas ni datos personales en el código ni en este archivo: el
  repositorio puede ser público. Las claves van en `.env.local` (local) y en las variables de Vercel.
- No publicar a producción sin que el equipo lo confirme; normalmente quieren revisar antes.
- Revisar en el celular: casi todos los usuarios entran desde el teléfono.
- Antes de terminar: `npm run typecheck` y `npm test` sin errores.

## Pendientes conocidos

- Variables de Vercel por cargar: `SUPABASE_SERVICE_ROLE_KEY` (después correr
  `npm run migrate:images -- --apply`), `RESEND_API_KEY`, `NEXT_PUBLIC_SENTRY_DSN`, `CRON_SECRET`.
- Crear el primer Punto Dcompras en Tarija desde `/plataforma` y definir el reparto de ganancias con el
  local aliado.
- Regenerar la voz de los anuncios con un plan de ElevenLabs con licencia comercial.
- Grabar a vendedores y compradores reales de Tarija para los anuncios.
