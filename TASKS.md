# TASKS — Cuádralo

Marca con tu nombre antes de empezar: `- [ ] (diego) …` / `- [ ] (silvestre) …` / `(cloud)` / `(local)`. Detalle de cada hito en `CLAUDE.md` §13. Flujo de ramas y PRs: `docs/setup/equipo-git.md`.

---

## Reparto v2 · mar 8 (noche) → mar 15 (Diego + Silvestre)

**Fechas duras (CDMX):** postulación **mar 15, 23:59** (se movió del jue 10, dicho por Diego el 13 dic) · entrega **mar 15, 23:59**, sin tardías (se movió del sáb 12). Congelar código **mar 15, 15:00** (se movió del lun 14, 18:00; dicho por Diego el 13 dic); enviar **mar 15, 20:00**.

### Ya quedó (al mar 8, 8 PM)
- [x] Cobro CoDi real con pey, webhook → "Pagada" en vivo, vencimiento, reabrir QR desde el panel (PRs 10–14, 16).
- [x] H5: panel en vivo con KPIs, lista y alertas (PR 13) · "Verificar pago" con una consulta manual (PR 15).
- [x] Facturas de prueba con Facturapi saliendo al pagar (dicho por Diego; anotar fecha y hora en `STATUS.md`).
- [x] Env vars en Vercel, webhook en pey, `.env.local` a Silvestre, ramas viejas borradas, contactos del jurado (fuera del repo).
- [x] CI de GitHub Actions (Silvestre, PR 17, fusionado).

### Carriles (dueño de cada archivo hasta el congelamiento)

Ambos hacen de todo, pero **cada archivo tiene un solo dueño**. Si necesitas uno del otro, pídeselo o espera a que fusione su PR.

| | **Diego** — vendedor, cobro y entrega | **Silvestre** — Modo B, formularios y calidad |
|---|---|---|
| Archivos | `src/app/cobro/**`, `src/app/panel/{page,live-panel,layout,panel-nav}.tsx`, `src/components/cuadralo/{sale-row,kpi-card,qr-panel,verify-payment-button,status-pill}.tsx`, `src/components/cuadralo/invoice-actions.tsx` (nuevo), `src/lib/pey/**`, `src/lib/sales/**` (menos la línea `TODO(H7)` de `payments.ts`), `src/lib/invoices/{facturapi,service}.ts`, `src/app/api/{sales,webhooks}/**`, `docs/entregables/**`, `THIRD_PARTY.md`, `TESTING.md`, `README.md` | `src/app/panel/mesa/**`, `src/app/panel/ventas/nueva/**`, `src/app/factura/**` (nuevo), `src/app/api/invoice-requests/**` (nuevo), `src/lib/invoice-requests/**` (nuevo), `src/lib/invoices/validation.ts` (nuevo), `src/components/cuadralo/invoice-request-link.tsx` (nuevo), `src/app/login/**`, `.github/**`, `e2e/**`, `playwright.config.ts`, `docs/design/**` |
| Ramas | `diego/h6-invoice-actions`, `diego/h9-cobro`, `diego/h8-prod-key`, `diego/h10-entregables` | `silvestre/h6-rfc`, `silvestre/h7-mesa`, `silvestre/h7-factura`, `silvestre/e2e-smoke`, `silvestre/h9-a11y` |

**Compartidos** (PR chico y avisando): `package.json`/`package-lock.json`, `src/lib/sales/types.ts` (Silvestre solo agrega tipos de H7), `firestore.rules` (Silvestre agrega `invoiceRequests`: sin acceso de cliente), `TASKS.md`, `STATUS.md` (en conflicto, conservar ambos lados).

**Contratos entre carriles**
- Silvestre reemplaza el `// TODO(H7)` de `src/lib/sales/payments.ts` por un hook inyectado `onPaidRestaurant(saleId)` (igual que `onPaidWithInvoice`). Es la única línea de `src/lib/sales/` que toca.
- Silvestre entrega `<InvoiceRequestLink token />`; **Diego** lo monta en `/cobro/[saleId]` cuando `mode === 'RESTAURANT'` y la venta está pagada.
- El viernes desde las **12:00**, Silvestre toma también los archivos de UI de Diego para la pasada final de a11y (Diego ya está en video y entregables).

---

### Mar 8 (noche) · hoy

**Diego**
- [x] (diego) **Fusionar PR 17 (CI)** (9 dic). Desde ahí todo PR debe salir verde antes del squash. Opcional: marcar el check como requerido en Settings → Branches.
- [ ] (diego) **Postulación en pey.build** (cierra jue 10, 23:59; hacerla hoy o mañana temprano): nombre, descripción breve, categoría e integrantes exactos (Diego Rodriguez Alvarez, Luis Carlos Silvestre Villa Guzman).
- [ ] (diego) Anotar en `STATUS.md` el ciclo real (hora, monto, venta → Pagada) y la primera factura de prueba.

**Silvestre**
- [x] (silvestre) `silvestre/h6-rfc`: `src/lib/invoices/validation.ts` (RFC de persona física 13 / moral 12 con regex del SAT, régimen ↔ uso CFDI, CP de 5 dígitos) + tests, conectado en `new-sale-form.tsx` con errores en español junto a cada campo.

### Mié 9 · factura en el panel + Modo B

**Diego**
- [ ] (diego) `diego/h6-invoice-actions`: `<InvoiceActions saleId invoice />` en `SaleRow`: **Reintentar factura** (si `FAILED`), **PDF** y **XML** (si `ISSUED`), con ID token, carga y error en español; mostrar `emailError` si el correo falló.
  - 13 dic (cloud): hecho en la rama `diego/factura-cobro-panel` (PR abierto, sin fusionar). Falta probarlo en producción.
- [ ] (diego) Resolver los `TODO(confirm)` de `src/lib/invoices/facturapi.ts` con lo que viste en las facturas de prueba (`payment_form` 03, `product_key`, si en test manda correo real) y anotarlo en `docs/plans/H6.md`.
- [ ] (diego) Probar a mano "Verificar pago" contra pey real (venta pagada con el webhook apagado un momento) y confirmar el `TODO(confirm)` de `src/lib/sales/verify.ts`.
- [x] (diego) Decidir con Silvestre si se reutiliza su código en C#. No se usó (13 dic): `THIRD_PARTY.md` → "Ninguno".

**Silvestre**
- [x] (silvestre) `silvestre/h7-mesa`: `/panel/mesa` con concepto + monto → `POST /api/sales` con `mode: 'RESTAURANT'` → `/cobro/[id]`.
- [x] (silvestre) `silvestre/h7-factura`: `onPaidRestaurant` crea `invoiceRequests/{token}` (un solo uso, expira en 24 h) y escribe `invoiceLinkToken` en `publicSales`; `POST /api/invoice-requests/[token]` (zod con la validación de RFC, guarda `customer`, llama `issueInvoiceForSale`, marca `usedAt`); `/factura/[token]` (formulario fiscal → "Factura enviada" → PDF/XML); `<InvoiceRequestLink>`; regla en `firestore.rules`; tests (token usado, vencido, inexistente, doble envío).

### Jue 10 · pulido de cobro, key de Diego · ⚠️ postulación 23:59

**Diego**
- [ ] (diego) Confirmar que la postulación quedó **enviada** antes de las 20:00.
- [ ] (diego) `diego/h9-cobro`: en `/cobro/[saleId]`, enlace "¿Cómo pago con CoDi?" a `/ayuda/codi` junto al QR; "Factura enviada" visible al pagar (Modo A); montar `<InvoiceRequestLink>` (Modo B); en el panel, `ring-ring` sólido en vez de `ring-ring/50`.
  - 13 dic (cloud): `<InvoiceRequestLink>` montado en `/cobro` y "Verificar pago" ya crea el link de factura en ventas de mesa (rama `diego/factura-cobro-panel`). Falta el ciclo real de Modo B en producción.
- [ ] (diego) H8: si Banamex ya está `ACTIVE`, cambiar a la key `cuadralo-hackaton` + su webhook y secreto en Vercel y cobrar $0.01 real. Si no, quedarse con la de pruebas y decirlo en `STATUS.md`.
- [ ] (diego) Ensayar el guion sobre la demo real y ajustar `docs/entregables/guion-video.md`.

**Silvestre**
- [ ] (silvestre) Terminar y fusionar H7. Si no sale hoy a las 23:59, se recorta y se borra de los entregables (decide Diego).
- [x] (silvestre) `silvestre/e2e-smoke`: e2e de rutas públicas (`/cobro/inexistente` y `/factura/token-falso` con mensaje claro), guard del panel (sin sesión → `/login`), `/login` con `ring-ring` sólido; `shots` con todas las pantallas (incluye `/panel/mesa` y `/factura/[token]`).

### Vie 11 → mar 15 · calidad, video y entregables · 🧊 congelar código mar 15, 15:00

**Orden hasta el congelamiento** (plan de Diego, 13 dic):
1. Terminar el funcionamiento completo de la app.
2. Pulir la UI: colores, animaciones, logos (ver la tarea de UI/UX abajo).
3. Repetir en producción todas las pruebas pendientes: "Verificar pago" contra pey real, una venta de mesa completa hasta la factura, "Reintentar factura" y descarga de PDF/XML. Quitar las `[PENDIENTE]` que pasen.
4. Congelar (mar 15, 15:00), grabar el video y enviar (mar 15, 20:00).

**Diego**
- [ ] (diego) `diego/h10-entregables`: quitar `[PENDIENTE]` y `‹…›` de `descripcion.md` y `TESTING.md` según lo que sí funcione; `node docs/entregables/count-words.mjs` (≤ 500 / ≤ 1000); copiar `TESTING.md` y `THIRD_PARTY.md` a la raíz; revisar `THIRD_PARTY.md` contra `package.json`.
  - 10 dic (cloud): borradores actualizados tras los PRs 19–24; quedan marcados "Verificar pago" contra pey real, botón "Reintentar factura", link de factura en `/cobro`, `DEMO_MODE`, repo, video y la pregunta del código en C#. Falta copiar `TESTING.md` y `THIRD_PARTY.md` a la raíz al cerrar.
- [ ] (diego) **Pulir el UI/UX de la app antes del congelamiento (mar 15, 15:00)**, después de terminar el funcionamiento: colores, animaciones y logos, más una pasada visual de landing, `/login`, `/panel`, nueva venta, `/panel/mesa`, `/cobro/[id]` y `/factura/[token]` (jerarquía, espaciado, copy, estados vacíos y de carga, celular), sobre capturas reales con `npm run shots` y `design:design-critique`. Respetar los dueños de archivos de arriba.
  - 14 dic (cloud): primera pasada en la rama `diego/pulido-ui` (PR abierto, sin fusionar, sale de la rama del historial por día): logo y favicon nuevos, botones con estado de carga y de presionado, un solo estilo de campos, y el momento del pago en `/cobro` (sello + palomita que se dibuja). Falta revisarlo en el preview con la cuenta demo, en compu y celular.
- [ ] (diego) Grabar el video (≤ 3 min, meta 2:45): problema → cobro CoDi real → "Pagada" en vivo + factura. Silvestre paga el QR en cámara.
- [ ] (diego) Decidir visibilidad del repo (propuesta: público el 15, tras revisar secretos).

**Silvestre** (desde las 12:00 también dueño de la UI de Diego)
- [ ] (diego) **Historial de ventas por día** (13 dic se asignó a Silvestre; 14 dic Diego lo pasó a su carril): poder ver las ventas de días anteriores en el panel, no solo las de hoy, con un resumen de lo importante de cada día: total cobrado, pendiente y vencido, número de ventas, facturas fallidas o sin pedir, y pagos extra o con monto distinto. [Alcance de "lo importante" por confirmar con Diego.]
  - 14 dic (cloud): hecho en la rama `diego/historial-por-dia` (PR abierto, sin fusionar): selector de días (últimos 30), resumen por día y el panel abre en el último día con ventas si hoy no hay. Falta revisarlo en el preview con la cuenta demo.
  - 14 dic (cloud): filtro por semana y por mes en el panel (pedido de Diego), rama `diego/historial-semana-mes` (PR abierto, sin fusionar).
- [ ] (silvestre) `silvestre/h9-a11y` (adelantado al jue 10: PR 23 para `/cobro` y panel, PR de formularios y `/factura`; falta la prueba en celular): crítica de diseño + a11y WCAG 2.1 AA de `/cobro`, `/panel`, formularios, `/panel/mesa` y `/factura` sobre capturas reales (contraste, foco, toque ≥ 44 px, estados no solo por color, QR ≥ 280 px, monto legible en video). Arreglar todo lo alto antes de congelar (mar 15, 15:00); anotar en `docs/design/a11y-review-h9.md`.
- [ ] (silvestre) Prueba en celular (Android e iOS si se puede) de `/cobro`, `/factura` y `/ayuda/codi`; bugs a `STATUS.md`.

### Mar 15 · margen y entrega · ⚠️ 23:59

**🧊 Código congelado (mar 15, tarde, dicho por Diego).** Lo que falta para enviar, en orden, está en `docs/entregables/README.md` → "Antes de enviar":
- [ ] (diego) Revisar la postulación en pey.build: exactamente Diego Rodriguez Alvarez y Luis Carlos Silvestre Villa Guzman.
- [ ] (diego + silvestre) Pruebas en producción, en incógnito, con la cuenta demo: cobro de $1 hasta "Factura enviada", PDF/XML, correo del CFDI, "Verificar pago", cobro en mesa hasta la factura. Lo que falle se borra de los textos (la lista dice qué frase).
- [ ] (silvestre) Revisar `/cobro`, `/factura` y `/ayuda/codi` en su celular.
- [ ] (diego + silvestre) Grabar el video con `docs/entregables/guion-video.md`, subirlo no listado y abrirlo en incógnito.
- [ ] (diego) Fusionar el PR de entregables (solo documentación; deja `TESTING.md` y `THIRD_PARTY.md` en la raíz).
- [ ] (diego) Hacer público el repo.
- [ ] (diego) Pegar los textos en pey.build y enviar antes de las 22:00.
- [ ] (diego + silvestre) No cambiar producción hasta resultados (19 dic).


- [ ] (diego + silvestre) Solo arreglos de bugs.
- [ ] (diego) En la mañana: cobro real de punta a punta en producción, en incógnito, con el login demo.
- [ ] (diego) Repo público si se decidió; video abriendo sin sesión; checklist §10 de `docs/entregables/README.md`; integrantes iguales al portal.
- [ ] (diego) **Enviar en pey.build antes de las 20:00.** Demo en línea hasta el 31 ene 2027.

---

## Historial por hito

### H1 · Andamiaje (5 dic)
- [x] (cloud) Repo, Next.js, Tailwind, shadcn base, ESLint
- [x] (cloud) `src/env.ts` con zod + `.env.example`
- [x] (cloud) Firebase admin/client
- [x] (cloud) `GET /api/health`
- [x] (cloud) Vitest + Playwright (`test`, `e2e`, `shots`)
- [x] (Diego/cloud) Proyecto en Vercel conectado al repo + link público: https://cuadralo-seven.vercel.app
- [x] (Diego) Proyecto Firebase (Auth email/contraseña + Firestore) y service account
- [x] (Diego) Env vars de Firebase en Vercel (Preview + Production); `/api/health` → firebase: true (5 dic)
- [ ] (Diego) `.env.local` en su compu

### H2 · Dirección y sistema de diseño (5–6 dic)
- [x] (cloud) `docs/design/direction.md`
- [x] (cloud) `src/styles/tokens.css` + mapeo Tailwind
- [x] (cloud) Componentes base: Card, Money, StatusPill, QrPanel, EmptyState, KpiCard, SaleRow (`docs/design/components.md`)
- [x] (cloud) Landing y layout del panel (panel aún sin auth: llega en H3/H5)

### H3 · Cobro QR real (6 dic) — código listo; prueba real bloqueada por API key de pey
- [x] (cloud) `lib/pey/client.ts` + tipos (confirmado contra OpenAPI de pey)
- [x] (cloud) `POST /api/sales` (zod, `reserveNumRef`, `POST /codi/qr`, `sales` + `publicSales`)
- [x] (cloud) `/login`, guard del panel, `/panel/ventas/nueva` y `/cobro/[saleId]` con QR desde `qrString`
- [x] (cloud) `firestore.rules`
- [x] (cloud) `firestore.rules`: `sales` solo para la cuenta que la creó + índice `createdBy`/`createdAt` + pruebas con emulador (`npm run test:rules`)
- [ ] (Diego) Publicar reglas **e índice** en Firebase: `firebase deploy --only firestore:rules,firestore:indexes` (esperar a que el índice diga "Habilitado" antes de probar el panel)
- [ ] (Diego) Crear tienda en pey y cargar `PEY_API_KEY` (Secret) en Vercel; opcional `SELLER_EMAILS`
- [ ] (Diego/local) Prueba real: venta de $0.01 → QR escaneable en `/cobro/[id]`

### H4 · Webhook real (7 dic)
- [x] (cloud) `POST /api/webhooks/pey` (firma, idempotencia, `markPaid`) + tests §9.3
- [ ] (Diego) Webhook en el portal de pey + `PEY_WEBHOOK_SECRET` en Vercel
- [x] (cloud) Conectar `issueInvoiceForSale` de H6 al webhook (con `after()`)
- [ ] (local) Ciclo real: QR → pago → webhook → PAID

### H6 · CFDI Modo A (8 dic)
- [x] (cloud) `lib/invoices` (InvoiceProvider + Facturapi) e `issueInvoiceForSale(saleId)` + tests — rama `claude/project-thread-ei59jb`
- [x] (cloud) `POST /api/sales/[id]/invoice/retry` y `POST /api/sales/[id]/invoice/download`
- [ ] (Diego) Cuenta Facturapi y `FACTURAPI_KEY` de **test** (`sk_test_…`) como Secret en Vercel (Preview + Production)
- [x] (H4) El webhook llama `issueInvoiceForSale(saleId)` después de `markPaid` en ventas `VENDOR`
- [ ] (local) Prueba real: venta pagada → CFDI test → correo → PDF/XML

### H9 · Pulido y accesibilidad (10 dic)
- [x] (cloud) `/ayuda/codi` con fuentes oficiales
- [x] (cloud) Revisión a11y de landing y componentes base; altos arreglados (`docs/design/a11y-review-h9.md`)
- [ ] (cloud) Crítica y a11y de `/cobro/[id]`, `/panel` y formularios cuando H3–H5 estén en `main`
- [ ] (H3, nota de H9) En `/cobro/[id]`, enlace visible "¿Cómo pago con CoDi?" a `/ayuda/codi` cerca del QR
- [ ] (H3/H5, nota de H9) Inputs: usar `border-input` (ahora 3.69:1) y el anillo `ring-ring` sólido, no `ring-ring/50`
- [ ] (H5, nota de H9) Panel: anunciar solo la fila que cambia (`aria-live` por fila o región aparte), no la lista entera

### H5, H7, H8, H10
Ver el reparto v2 arriba.
