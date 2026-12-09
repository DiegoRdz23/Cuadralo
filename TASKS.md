# TASKS — Cuádralo

Marca con tu nombre antes de empezar: `- [ ] (diego) …` / `- [ ] (silvestre) …` / `(cloud)` / `(local)`. Detalle de cada hito en `CLAUDE.md` §13. Flujo de ramas y PRs: `docs/setup/equipo-git.md`.

---

## Reparto 8–12 dic (Diego + Silvestre)

**Fechas duras (CDMX):** postulación **jue 10 dic, 23:59** · entrega **sáb 12 dic, 23:59**, sin tardías. Meta interna: congelar código **vie 11, 18:00**; enviar **sáb 12, 20:00**.

**Regla de oro:** si el ciclo real (QR → pago → webhook → PAID) no ha salido para el **mié 9 en la noche**, los dos se pasan a destrabarlo y se pausa lo demás (`CLAUDE.md` §13).

### Carriles: quién es dueño de qué archivos

Cada quien toca solo sus archivos. Si necesitas cambiar uno del otro, avísale y que lo haga él (o pídele permiso y hazlo en un PR chico aparte).

| | **Diego** — cobro, panel y demo | **Silvestre** — factura, Modo B y calidad |
|---|---|---|
| Hitos | H3/H4 prueba real, **H5** panel, H8, H10 (video y entregables) | **H6** prueba real y UI de factura, **H7** Modo B, CI, e2e, a11y final |
| Archivos | `src/lib/pey/**`, `src/lib/sales/**` (menos la línea H7 de `payments.ts`), `src/app/api/sales/route.ts`, `src/app/api/sales/[id]/verify/**`, `src/app/api/webhooks/**`, `src/app/panel/page.tsx`, `src/app/panel/ventas/**`, `src/app/cobro/**`, `src/components/cuadralo/{sale-row,kpi-card,qr-panel}.tsx`, `docs/entregables/**` | `src/lib/invoices/**`, `src/lib/invoice-requests/**` (nuevo), `src/app/api/sales/[id]/invoice/**`, `src/app/api/invoice-requests/**` (nuevo), `src/app/panel/mesa/**`, `src/app/factura/**` (nuevo), `src/components/cuadralo/invoice-*.tsx` (nuevos), `.github/workflows/**` (nuevo), `e2e/**`, `docs/design/**` |
| Ramas | `diego/h5-panel-live`, `diego/h5-verify`, `diego/h8-prod-key`, `diego/h10-entregables` | `silvestre/ci-checks`, `silvestre/h6-invoice-ui`, `silvestre/h7-mesa`, `silvestre/h7-factura`, `silvestre/h9-a11y` |
| Tests | Vitest de `verify`, `markPaid`, cliente pey | Vitest de `invoice-requests`, e2e Playwright, CI |

**Archivos compartidos** (cambios chicos y avisando): `package.json` / `package-lock.json` (una dependencia nueva = PR propio), `src/lib/sales/types.ts` (Silvestre agrega solo tipos de H7), `firestore.rules`, `TASKS.md`, `STATUS.md` (cada quien su entrada; en conflicto se conservan ambos lados).

**Puntos de contacto (contratos):**
- Silvestre hace `src/components/cuadralo/invoice-actions.tsx` (`<InvoiceActions saleId invoice />`: Reintentar factura, PDF, XML, con el ID token). Diego lo monta en `SaleRow`.
- Silvestre hace `src/components/cuadralo/invoice-request-link.tsx` ("Pide tu factura" con `invoiceLinkToken`). Diego lo monta en `/cobro/[saleId]` cuando `mode === 'RESTAURANT'` y la venta está pagada.
- Diego deja `POST /api/sales/[id]/verify` → `{ status }`; el botón "Verificar pago" vive en el panel (Diego).
- Silvestre reemplaza el `// TODO(H7)` de `src/lib/sales/payments.ts` con una llamada a un hook `onPaidRestaurant(saleId)` que inyecta desde su módulo (igual que `onPaidWithInvoice`). Es la única línea de `src/lib/sales/` que toca.

---

### Diego · pendientes fuera del código (lo que quedó abierto)

- [ ] (diego) **Hoy 8 dic:** pasarle a Silvestre los valores de `.env.local` por un canal privado (WhatsApp/Signal directo), nunca por el repo ni el chat del proyecto.
- [ ] (diego) Crear/conectar la tienda en pey y sacar la API key de producción (`cuadralo-hackaton`, Banamex). Confirmar que tiene **CoDi habilitado**: si `POST /codi/qr` responde `API key does not have CoDi enabled`, aún no.
- [ ] (diego) Cargar en Vercel (Preview + Production, tipo Secret): `PEY_API_KEY`, `PEY_WEBHOOK_SECRET` (de la key **de pruebas** mientras la de Banamex se activa), `FACTURAPI_KEY` (`sk_test_…`), `DEMO_MODE=true`, `NEXT_PUBLIC_DEMO_EMAIL`, `NEXT_PUBLIC_DEMO_PASSWORD`. Redeploy y revisar `/api/health`.
- [ ] (diego) Crear el webhook en el portal de pey → `https://cuadralo-seven.vercel.app/api/webhooks/pey` (uno por key; al cambiar de key, cambiar URL y secreto).
- [ ] (diego) Publicar `firestore.rules` en Firebase (consola → Firestore → Reglas).
- [ ] (diego) Correr el **ciclo real**: venta de $0.01 → QR → pagar desde la app → webhook → "Pagada" en `/cobro` y en Firestore. Anotarlo en `STATUS.md` con hora.
- [ ] (diego + silvestre) **Timbrado real** (modo test): venta con datos fiscales pagada → CFDI → correo → PDF/XML.
- [ ] (diego) Correos y celulares de Diego y Silvestre para el contacto del jurado → `docs/entregables/TESTING.md`.
- [ ] (diego + silvestre) Decidir si se reutiliza el código de facturas en C# de Silvestre. Si sí → declararlo en `THIRD_PARTY.md`; si no → "Ninguno".
- [ ] (diego) Decidir visibilidad del repo (propuesta: público el 12, después de revisar que no haya secretos).
- [ ] (diego) **Postulación en pey.build antes del jue 10, 23:59** (meta: mié 9): nombre, descripción breve, categoría e integrantes exactos (Diego Rodriguez Alvarez, Luis Carlos Silvestre Villa Guzman).
- [ ] (diego) Borrar las ramas remotas ya fusionadas (`claude/project-thread-*`, `cloud/*`) en GitHub.

---

### Martes 8 (noche) · arrancar

**Diego**
- [ ] (diego) Pendientes de "Hoy 8 dic" de arriba: `.env.local` a Silvestre, tienda y key de pey, env vars en Vercel, webhook, reglas.
- [ ] (diego) Si la key ya cobra: primera venta real de $0.01.

**Silvestre**
- [ ] (silvestre) Clonar con `docs/setup/equipo-git.md`, `npm ci`, `.env.local`, `npm run dev`, `/api/health` en `true`.
- [ ] (silvestre) Correr los 4 checks en su compu: `npm run lint; npm run typecheck; npm test; npm run build`.
- [x] (silvestre) **CI** (`silvestre/ci-checks`, PR abierto 8 dic): `.github/workflows/ci.yml` en cada PR y push a `main` con Node 22 → `npm ci`, `lint`, `typecheck`, `test`, `build`, y `e2e` (Playwright con `npx playwright install --with-deps chromium`). Sin secretos (el build no los necesita). Primer PR para estrenar el flujo de squash.

### Miércoles 9 · ciclo real + panel + factura

**Diego** (H3/H4 real + H5)
- [ ] (diego) Ciclo real completo con la key de pruebas; arreglar lo que salga (`src/lib/pey`, webhook). Revisar logs en Vercel.
- [x] (cloud) **H5 panel en vivo** (`diego/h5-panel-live`): `/panel` escucha `sales` del día con `onSnapshot`; KPIs Cobrado / Pendiente / Vencido (vencida por `expiresAt` al leer); lista con `SaleRow` (estado de pago + factura); resaltado breve de la fila que cambia (respeta `prefers-reduced-motion`); `aria-live` solo de la fila que cambia; alertas de `AMOUNT_MISMATCH` y `extraPayments`.
- [x] (cloud) **H5 verificar pago** (`claude/project-thread-03ic92`): `POST /api/sales/[id]/verify` (una consulta a `GET /transaction/codi/qr/{id}`, sin polling) + tests + botón "Verificar pago" en pendientes.
- [ ] (diego) Postulación en pey.build.

**Silvestre** (H6 real + UI de factura)
- [ ] (silvestre) Timbrado real en local con `sk_test_…`: venta con datos fiscales → pagar (o simular solo en test) → `invoice.status = ISSUED`. Resolver los `TODO(confirm)` de `src/lib/invoices/facturapi.ts` (`payment_form` 03, `product_key`, CSD en test, correo en test) con la doc de Facturapi y su experiencia; anotar la respuesta en `docs/plans/H6.md`.
- [ ] (silvestre) **UI de factura** (`silvestre/h6-invoice-ui`): `<InvoiceActions>` con Reintentar factura / Descargar PDF / Descargar XML (llaman a `/api/sales/[id]/invoice/retry|download`), estados de carga y error en español. Avisar a Diego para montarlo en `SaleRow`.
- [ ] (silvestre) Validación de RFC (regex SAT persona física/moral) y régimen ↔ uso CFDI en el formulario de nueva venta: **lógica en `src/lib/invoices/validation.ts` + tests**; Diego la conecta en `new-sale-form.tsx`.

### Jueves 10 · Modo B + key de Diego · ⚠️ cierre de postulación 23:59

**Diego** (H8)
- [ ] (diego) Confirmar que la postulación quedó enviada (si no se hizo el 9, hacerla antes de las 20:00).
- [ ] (diego) Si la cuenta Banamex ya está `ACTIVE`: cambiar a la key `cuadralo-hackaton` + su webhook y secreto en Vercel (`diego/h8-prod-key` si hay cambios de código) y cobrar $0.01 real. Si no está activa: dejar la key de pruebas y decirlo en `STATUS.md`.
- [ ] (diego) `/cobro/[saleId]`: enlace visible "¿Cómo pago con CoDi?" a `/ayuda/codi` cerca del QR; inputs con `border-input` y `ring-ring` sólido (notas de H9); montar `<InvoiceRequestLink>`.
- [ ] (diego) Ensayar el guion del video sobre la demo real y ajustar `docs/entregables/guion-video.md`.

**Silvestre** (H7 Modo B)
- [ ] (silvestre) `silvestre/h7-mesa`: `/panel/mesa` con concepto + monto → `POST /api/sales` con `mode: 'RESTAURANT'` → `/cobro/[id]`.
- [ ] (silvestre) `silvestre/h7-factura`: hook `onPaidRestaurant` crea `invoiceRequests/{token}` (un solo uso, expira) y escribe `invoiceLinkToken` en `publicSales`; `POST /api/invoice-requests/[token]` (zod, timbra con `issueInvoiceForSale`, marca `usedAt`); `/factura/[token]` (formulario fiscal → timbra → descarga PDF/XML); `<InvoiceRequestLink>`; reglas y tests (token usado, vencido, inexistente, doble envío).
- [ ] (silvestre) Si H7 no cabe para el jueves 23:59: se recorta y se borra del texto de entregables (lo decide Diego).

### Viernes 11 · calidad, video y entregables · 🧊 congelar código 18:00

**Diego** (H10)
- [ ] (diego) Quitar marcas `[PENDIENTE]` y `‹…›` de `descripcion.md` y `TESTING.md` según lo que sí funcione; `node docs/entregables/count-words.mjs` (≤ 500 / ≤ 1000).
- [ ] (diego) Grabar el video (≤ 3 min, meta 2:45): problema en los primeros segundos → cobro CoDi real → reacción (Pagada en vivo + factura). Silvestre paga el QR en cámara o maneja la segunda pantalla.
- [ ] (diego) Copiar `TESTING.md` y `THIRD_PARTY.md` a la raíz del repo; revisar `THIRD_PARTY.md` contra `package.json` final.

**Silvestre** (H9 final, toma también los archivos de Diego este día)
- [ ] (silvestre) `npm run shots` de `/`, `/login`, `/panel`, `/panel/ventas/nueva`, `/panel/mesa`, `/cobro/[id]`, `/factura/[token]` (desktop y móvil).
- [ ] (silvestre) Crítica de diseño + a11y WCAG 2.1 AA (`docs/design/a11y-review-h9.md`): contraste, foco, toque ≥ 44 px, estados no solo por color, QR ≥ 280 px, monto legible en video. Arreglar todo lo alto en `silvestre/h9-a11y`.
- [ ] (silvestre) e2e: smoke de rutas públicas (`/`, `/login`, `/ayuda/codi`, `/cobro/inexistente` → mensaje claro, `/factura/token-falso` → mensaje claro) y `e2e/panel.spec.ts` para el guard (sin sesión → `/login`).
- [ ] (silvestre) Prueba exploratoria en el celular (Android/iOS) de `/cobro` y `/factura`: anotar bugs en `STATUS.md`.

### Sábado 12 · margen y entrega · ⚠️ 23:59

- [ ] (diego + silvestre) Solo arreglos de bugs; nada nuevo.
- [ ] (diego) En la mañana: un cobro real de punta a punta en producción (demo en incógnito, login demo).
- [ ] (diego) Repo público (si se decidió) tras revisar secretos; video subido y abriendo sin sesión.
- [ ] (diego) Checklist de `docs/entregables/README.md` (§10) completo; integrantes iguales al portal.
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
- [ ] (Diego) Publicar `firestore.rules` en Firebase (consola → Firestore → Reglas)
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
Ver el reparto 8–12 dic arriba.
