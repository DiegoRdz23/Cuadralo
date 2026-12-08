# TASKS — Cuádralo

Marca con tu rol antes de empezar: `- [ ] (cloud) …` / `- [ ] (local) …`. Detalle de cada hito en `CLAUDE.md` §13.

## H1 · Andamiaje (5 dic)
- [x] (cloud) Repo, Next.js, Tailwind, shadcn base, ESLint
- [x] (cloud) `src/env.ts` con zod + `.env.example`
- [x] (cloud) Firebase admin/client
- [x] (cloud) `GET /api/health`
- [x] (cloud) Vitest + Playwright (`test`, `e2e`, `shots`)
- [x] (Diego/cloud) Proyecto en Vercel conectado al repo + link público: https://cuadralo-seven.vercel.app
- [x] (Diego) Proyecto Firebase (Auth email/contraseña + Firestore) y service account
- [x] (Diego) Env vars de Firebase en Vercel (Preview + Production); `/api/health` → firebase: true (5 dic)
- [ ] (Diego) `.env.local` en su compu

## H2 · Dirección y sistema de diseño (5–6 dic)
- [x] (cloud) `docs/design/direction.md`
- [x] (cloud) `src/styles/tokens.css` + mapeo Tailwind
- [x] (cloud) Componentes base: Card, Money, StatusPill, QrPanel, EmptyState, KpiCard, SaleRow (`docs/design/components.md`)
- [x] (cloud) Landing y layout del panel (panel aún sin auth: llega en H3/H5)

## H3 · Cobro QR real (6 dic) — código listo; prueba real bloqueada por API key de pey
- [x] (cloud) `lib/pey/client.ts` + tipos (confirmado contra OpenAPI de pey)
- [x] (cloud) `POST /api/sales` (zod, `reserveNumRef`, `POST /codi/qr`, `sales` + `publicSales`)
- [x] (cloud) `/login`, guard del panel, `/panel/ventas/nueva` y `/cobro/[saleId]` con QR desde `qrString`
- [x] (cloud) `firestore.rules`
- [ ] (Diego) Publicar `firestore.rules` en Firebase (consola → Firestore → Reglas)
- [ ] (Diego) Crear tienda en pey y cargar `PEY_API_KEY` (Secret) en Vercel; opcional `SELLER_EMAILS`
- [ ] (Diego/local) Prueba real: venta de $0.01 → QR escaneable en `/cobro/[id]`

## H4 · Webhook real (7 dic)
- [x] (cloud) `POST /api/webhooks/pey` (firma, idempotencia, `markPaid`) + tests §9.3
- [ ] (Diego) Webhook en el portal de pey + `PEY_WEBHOOK_SECRET` en Vercel
- [x] (cloud) Conectar `issueInvoiceForSale` de H6 al webhook (con `after()`)
- [ ] (local) Ciclo real: QR → pago → webhook → PAID

## H6 · CFDI Modo A (8 dic)
- [x] (cloud) `lib/invoices` (InvoiceProvider + Facturapi) e `issueInvoiceForSale(saleId)` + tests — rama `claude/project-thread-ei59jb`
- [x] (cloud) `POST /api/sales/[id]/invoice/retry` y `POST /api/sales/[id]/invoice/download`
- [ ] (Diego) Cuenta Facturapi y `FACTURAPI_KEY` de **test** (`sk_test_…`) como Secret en Vercel (Preview + Production)
- [x] (H4) El webhook llama `issueInvoiceForSale(saleId)` después de `markPaid` en ventas `VENDOR`
- [ ] (local) Prueba real: venta pagada → CFDI test → correo → PDF/XML

## H9 · Pulido y accesibilidad (10 dic)
- [x] (cloud) `/ayuda/codi` con fuentes oficiales
- [x] (cloud) Revisión a11y de landing y componentes base; altos arreglados (`docs/design/a11y-review-h9.md`)
- [ ] (cloud) Crítica y a11y de `/cobro/[id]`, `/panel` y formularios cuando H3–H5 estén en `main`
- [ ] (H3, nota de H9) En `/cobro/[id]`, enlace visible "¿Cómo pago con CoDi?" a `/ayuda/codi` cerca del QR
- [ ] (H3/H5, nota de H9) Inputs: usar `border-input` (ahora 3.69:1) y el anillo `ring-ring` sólido, no `ring-ring/50`
- [ ] (H5, nota de H9) Panel: anunciar solo la fila que cambia (`aria-live` por fila o región aparte), no la lista entera

## H5, H7, H8, H10
Ver `CLAUDE.md` §13.
