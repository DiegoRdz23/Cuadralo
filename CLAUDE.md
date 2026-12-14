# CLAUDE.md — Cuádralo · Hackatón México 2026

> Instrucciones del repo para **cualquier agente de Claude** que trabaje aquí: Claude Code en la compu de Diego y el agente en la nube (Claude con acceso a GitHub y Vercel).
> Vive en la raíz del repo. Las reglas de Next.js para agentes están en `AGENTS.md` (las regenera `next dev`); léelas también. Léelo completo al empezar cada sesión. Si algo aquí contradice lo que pide el equipo en la conversación, gana el equipo; avisa la contradicción.

---

## 0. Protocolo de sesión (obligatorio)

**Al empezar:**
1. `git pull` y lee `STATUS.md` (estado, quién hace qué, bloqueos) y `TASKS.md` (pendientes por hito).
2. Identifica tu rol (sección 2) y toma solo tareas de tu carril. Márcalas en `TASKS.md` con tu rol antes de empezar: `- [ ] (cloud) H3 · webhook…`.
3. Si la tarea es nueva o ambigua, usa el flujo de la sección 3 (brainstorming → plan) antes de tocar código.

**Al terminar (o cada ~1 h de trabajo):**
1. Corre la verificación de la sección 12.
2. Commit + push a tu rama; abre o actualiza el PR.
3. Actualiza `STATUS.md`: qué quedó, qué falta, bloqueos, link al preview de Vercel. Una entrada fechada por sesión, la más reciente arriba.

**Reglas fijas:**
- UI y textos para usuarios en **español (México)**. Código, nombres, commits y comentarios técnicos en **inglés**.
- Diego trabaja en **Windows**: todo comando para él va en **PowerShell**. Los scripts del repo deben correr en Windows (usa `npm` scripts y Node; nada de `bash`/`sed` en `package.json`).
- **No inventes nada del API de pey ni de Facturapi.** Lo confirmado está en las secciones 6 y 7. Lo demás va como `// TODO(confirm): …` y se pregunta.
- **Nunca** una integración simulada como solución final. Los *fakes* solo viven en tests.
- **Nunca** secretos en el repo, en logs, en el chat ni en código del navegador.

---

## 1. Producto

**Cuádralo** cobra con CoDi y amarra cada pago con su factura.

- **Problema:** quien vende sin contador no sabe qué facturas ya le pagaron; las transferencias llegan sin referencia clara y hay que cruzarlas a mano. Del lado del comprador, pedir factura en un restaurante exige ticket, portal y folios.
- **Solución:** cada venta nace con su propio **cobro CoDi** (API de pey). Cuando el cliente paga desde su banco, el **webhook de pey** dice exactamente qué venta se pagó; Cuádralo la marca como pagada en vivo y **timbra el CFDI** (Facturapi).
- **Diferenciador:** las apps de conciliación concilian *después*, adivinando. Cuádralo concilia *desde el origen*: el pago trae la referencia de su venta.

| Modo | Para quién | Datos fiscales | Prioridad |
|---|---|---|---|
| **A · Vendedor** | Pyme / freelancer (ej. tienda de cámaras) | El vendedor los captura **antes**; al pagar, la factura sale sola | **P1** — de punta a punta primero |
| **B · Restaurante** | Consumo inmediato | El cliente paga en mesa y **después** abre un link, captura su RFC y recibe su CFDI | P2 |

Un solo negocio cobra en la demo: el de Diego (titular de las credenciales). **No construyas multi-tenant ni cobro a nombre de terceros** (lo prohíben las reglas).

**Fricción real que el producto debe asumir:** para pagar con CoDi, el **pagador** también debe tener CoDi activado en su app bancaria, y esa activación puede tardar (lo vivimos en BBVA). El producto debe guiarlo (`/ayuda/codi`) y el pitch debe tenerlo resuelto.

---

## 2. Roles de los agentes

El trabajo se reparte entre dos agentes que comparten **un repo en GitHub** y **un proyecto en Vercel**. Se coordinan solo por el repo (`STATUS.md`, `TASKS.md`, PRs). Nunca trabajen en la misma rama a la vez.

| | **Agente en la nube** (`cloud`) | **Claude Code local** (`local`) |
|---|---|---|
| Dónde corre | Contenedor en la nube; GitHub + Vercel MCP | Compu de Diego (Windows) |
| Alcanza `api.pey.mx` | **No** (el proxy lo bloquea) | **Sí** |
| Secretos | **Ninguno.** Nunca los pide ni los ve | `.env.local` de Diego |
| Fuerte en | Andamiaje, UI completa, modelo de datos, tests, refactors largos, deploys, leer logs de Vercel, trabajar mientras Diego no está | Integración real con pey (QR, webhook con túnel, pagos de $0.01), Facturapi con llave real, depurar contra servicios reales |
| Ramas | `cloud/<hito>-<tema>` | `local/<hito>-<tema>` |

Las personas usan `diego/<hito>-<tema>` y `silvestre/<hito>-<tema>`. Flujo de ramas, PRs y `.env.local` del equipo: `docs/setup/equipo-git.md`.

**Cómo prueba el agente `cloud` lo que toca pey:** no puede llamar al API desde su shell. Despliega a un preview de Vercel (donde Diego ya cargó las env vars) y revisa runtime logs con el MCP de Vercel. Para el ciclo de pago le pide a Diego, en `STATUS.md` o en el chat, que pague el QR del preview.

**Diego** captura las llaves en Vercel y en `.env.local`, paga los QR de prueba, aprueba PRs a `main` y decide alcance.

---

## 3. Flujos de trabajo con skills

Usa las skills instaladas como flujo estándar. Si una no está disponible en tu entorno, sigue el mismo orden a mano. Los nombres pueden llevar prefijo de plugin (`superpowers:…`, `design:…`, `vercel:…`).

### 3.1 Feature nueva (cualquier hito)
1. **`superpowers:brainstorming`** — aclara qué se construye y por qué, con este archivo como contexto. Salida: notas cortas en el PR o en `docs/decisions/`.
2. **`superpowers:writing-plans`** — plan por pasos con archivos a tocar y criterio de "hecho". Guárdalo en `docs/plans/<hito>.md`.
3. Ejecuta con **`superpowers:subagent-driven-development`** (tareas independientes en paralelo) o **`superpowers:executing-plans`** (lineal). Para features con código existente, **`feature-dev:feature-dev`** es válido.
4. **`superpowers:test-driven-development`** para lógica de negocio: webhook, `markPaid`, `reserveNumRef`, validaciones, cliente de pey.
5. **`superpowers:verification-before-completion`** — nada se declara terminado sin correr la verificación de la sección 12 y ver la salida.
6. **`superpowers:requesting-code-review`** (o **`engineering:code-review`**) antes de pedir merge.
7. **`superpowers:finishing-a-development-branch`** — PR limpio, descripción con qué cambió, cómo probarlo y link al preview.

### 3.2 Bug o comportamiento raro
**`superpowers:systematic-debugging`** (o **`engineering:debug`**): reproducir → aislar → hipótesis → arreglo con test que lo cubra. En producción: **`vercel:vercel-cli`** / MCP de Vercel (`get_runtime_errors`, luego `get_runtime_logs`).

### 3.3 Diseño (flujo completo)
Objetivo: que la demo se vea como un producto real, no como un template, y que luzca en un video de 3 minutos.

1. **Dirección visual** — **`frontend-design`** (o `anthropic-skills:frontend-design`): define la dirección antes de escribir componentes. Entregable: `docs/design/direction.md` con tono, paleta (tokens), tipografía, radios, sombras y 2–3 referencias de intención. Restricción: nada de gradientes morados genéricos ni look de "dashboard de plantilla".
2. **Sistema** — **`design:design-system`**: tokens en `src/styles/tokens.css` (CSS variables) + mapeo en Tailwind; componentes base sobre shadcn/ui (`Button`, `Card`, `Badge` de estado, `Money`, `StatusPill`, `QrPanel`, `EmptyState`). Documenta variantes y estados en `docs/design/components.md`.
3. **Exploración de pantallas (opcional)** — **`superdesign:superdesign`** para explorar 2–3 variantes de las pantallas clave (`/cobro/[id]`, `/panel`) antes de implementarlas. Si no está disponible, bocetos en `docs/design/`.
4. **Copy** — **`design:ux-copy`**: botones, estados, errores y vacíos en español natural. Glosario en la sección 9.4.
5. **Implementación** — con los tokens y componentes; mobile-first.
6. **Crítica** — **`design:design-critique`** sobre capturas reales (Playwright, sección 12) de cada pantalla: jerarquía, legibilidad del QR y del monto, consistencia.
7. **Accesibilidad** — **`design:accessibility-review`** (WCAG 2.1 AA): contraste, foco, tamaño de toque ≥ 44 px, estados que no dependan solo del color.
8. Itera hasta que la crítica no tenga hallazgos de prioridad alta.

### 3.4 Antes de cada deploy a producción
**`engineering:deploy-checklist`** + **`vercel:env-vars`** (todas las env vars presentes en Production) + **`vercel:deploy`**. Revisión de seguridad ligera del webhook y de los Route Handlers con **`claude-security`** si está disponible.

---

## 4. Reglas del hackatón que el código debe respetar

Fuente: https://hackatonmexico.com/reglas

1. Generar al menos un **Mensaje de Cobro CoDi** con el API de pey **y reaccionar a su resultado** (webhook).
2. Funcionar en **producción** (`https://api.pey.mx`; pey no tiene sandbox separado).
3. **Credenciales solo en backend / env vars.**
4. **No guardar datos que pey marque como no almacenables** → política conservadora de la sección 8.4.
5. **Rate limits:** sin polling; el estado llega por webhook y el frontend escucha Firestore.
6. **Demo pública** con link; si hay login, credenciales de prueba.
7. El nombre no puede incluir "pey" ni "CoDi".
8. Entrega final: **15 dic 2026, 23:59 CDMX** (se movió del 12 dic), sin entregas tardías. (La postulación ya está hecha en pey.build.)

---

## 5. Stack y arquitectura

| Capa | Elección | Nota |
|---|---|---|
| App | **Next.js 16 (App Router) + TypeScript** | Cache Components activo: **sin** `export const runtime` (Node.js es el default y la opción no está soportada). Handlers que leen env o datos por request usan `await connection()` |
| UI | **Tailwind CSS + shadcn/ui** + tokens propios | Sección 3.3 |
| Estado en vivo | **Firestore** (`onSnapshot`) | Sin polling a pey |
| Auth | **Firebase Auth** (email/contraseña) | Solo panel del vendedor |
| Servidor | **firebase-admin** | Toda escritura pasa por el servidor |
| Webhook | **`standardwebhooks`** | pey firma con Standard Webhooks |
| QR | **`qrcode`** sobre `qrString` | No usar `generateImage` (pey advierte que alenta la respuesta) |
| CFDI | **Facturapi** (`facturapi`), modo test | Detrás de la interfaz `InvoiceProvider` |
| Validación | **zod** | Inputs de API y env vars |
| Tests | **Vitest** (+ Playwright para capturas y smoke e2e) | |
| Hosting | **Vercel** | Preview por PR, Production desde `main` |

```
Vendedor (panel) ──POST /api/sales──▶ Backend ──POST /codi/qr──▶ pey
        ▲                                │  guarda Sale{PENDING,numRef,codiQrId}
        │ onSnapshot                     ▼
        └──────────── Firestore ◀── POST /api/webhooks/pey ◀── pey (codi.qr.payment_received)
                                         ├─ verifica firma + idempotencia (webhook-id)
                                         ├─ localiza venta (externalMetadata.saleId → numRef)
                                         ├─ marca PAID (transacción) y valida monto
                                         └─ timbra CFDI (Facturapi) → envía al cliente
```

---

## 6. API de pey — confirmado

Docs: https://docs.pey.mx · OpenAPI: https://docs.pey.mx/openapi.json

### 6.1 Autenticación y cuentas
- `Authorization: Bearer <API_KEY>`. Base: `https://api.pey.mx`. Probar con **$0.01 MXN**.
- Cada API key está ligada a **una cuenta CoDi**. Si esa cuenta no está `ACTIVE`, el API responde (visto en pruebas reales):
  `{"error":{"message":"API key does not have CoDi enabled","type":"INVALID_STATE"}}` → muéstralo en la UI como "La cuenta de cobro aún no está activa".
- Hay dos keys:
  - `cuadralo-pruebas` → cuenta de pruebas pública de pey (**activa**). Lo pagado ahí no se devuelve. Para desarrollo.
  - `cuadralo-hackaton` → Banamex de Diego (en activación, hasta 5 días hábiles desde el 1 dic). **La demo final usa esta.**
- Cada key tiene **su propio webhook y secreto**. Al cambiar de key hay que cambiar ambos en Vercel.

### 6.2 `POST /codi/qr`
| Campo | Tipo | Oblig. | Reglas |
|---|---|---|---|
| `amount` | number | Sí | Pesos (no centavos). Usa > 0 |
| `concept` | string | No | **≤ 40 caracteres** (lo ve el pagador) |
| `expiration` | integer | No | Segundos; `0` = sin expiración; si se define, **≥ 360**. **El QR puede pagarse más de una vez hasta expirar** |
| `numRef` | string | No | **`^[0-9]{1,7}$`** |
| `generateImage` | boolean | No | No usar |
| `bankAccountId` | string | No | Si se omite, usa la cuenta de la key |
| `metadata` | object | No | ≤ 50 pares; claves ≤ 40; valores escalares ≤ 500; regresan como string |

`201` → `{ id /* IDC, ej. "357820a0ce" */, qrString, qrImage }`. Errores: 400, 429 `CALL_LIMIT_REACHED`, 500, 503.

### 6.3 `POST /codi/pn` (P2)
`amount` (> 0, ≤ 1,000,000), `phoneNumber` (10 dígitos), `concept?`, `expiration?` (≥ 360, default 360), `numRef?`, `bankAccountId?`, `metadata?` → `200 { transactionId, codiId }`.

### 6.4 Consultas (solo botón manual "Verificar pago"; nunca polling)
- `GET /transaction/codi/qr/{id}` → `{ items: [{ id, status: "PENDING"|"PAID", amount, amountBreakdown, currency, paymentMethod, description, dateCreated, datePaid?, metadata }], nextToken }`.
- `GET /transaction/{id}`.

### 6.5 Webhooks
- Se configuran en el portal (Desarrollador → engrane de la key → "Crear Webhook"). **Uno por key.** Secreto tipo `whsec_…`, rotable. Historial en "Webhook Logs".
- **Standard Webhooks**: verificar sobre el **body crudo** con el SDK. Header **`webhook-id` = clave de idempotencia**.
- `TODO(confirm)`: reintentos y timeout → responde 2xx rápido.

```json
{
  "type": "codi.qr.payment_received",
  "amount": 150,
  "apiKeyId": "01M3QMMR6X9CBVDY1SF3G8QWNW",
  "bankAccountId": "01JBAVWE4NS5TGXHWGMX3KH23Q",
  "codiQrId": "35a13c183a",
  "concept": "(dev) Order 345",
  "datePaid": 1790724818,
  "numRef": "34567",
  "transactionId": "01M3QR8H0RH0XBCKYYD242YXNV",
  "metadata": {
    "clabe": "000000000000000000", "bankCode": 40012, "accountType": 40,
    "description": "(dev) Order 345", "trackingKey": "0192191042",
    "externalMetadata": { "orderId": "12345", "customerEmail": "customer@example.com" }
  }
}
```
`codi.pn.payment_received`: misma forma, sin `codiQrId`. **Lo que mandamos en `metadata` regresa en `metadata.externalMetadata`.**

---

## 7. Facturapi — confirmado y pendiente

- Docs: https://docs.facturapi.io · API: https://docs.facturapi.io/api/
- **Modo de prueba sin tarjeta** (`sk_test_…`); licencia API con prueba gratis de 14 días; en live, $0.60 por timbre.
- Ejemplo oficial (adaptado):
```ts
import Facturapi from 'facturapi';
const facturapi = new Facturapi(process.env.FACTURAPI_KEY!);
await facturapi.invoices.create({
  customer: { legal_name, email, tax_id, tax_system, address: { zip } },
  items: [{ quantity: 1, product: { description, product_key, price, taxes: [{ type: 'IVA', rate: 0.16 }] } }],
  use: 'G03',
  payment_form: '03', // TODO(confirm) con contador: CoDi liquida por SPEI → "03 Transferencia"
});
```
- **Confirmado (H6, SDK 6.1):** modo test **no** envía al SAT ni tiene validez fiscal (decláralo en la descripción). Correo: `invoices.sendByEmail(id, { email })`. Descarga: `invoices.downloadPdfUrl(id)` / `downloadXmlUrl(id)` dan un enlace temporal que **no se guarda**. `202` = pending: no re-crear, consultar con `retrieve`. Detalle en `docs/plans/H6.md`; código en `src/lib/invoices/`.
- `TODO(confirm)`: `product_key` de demo (hoy `01010101`, configurable con `FACTURAPI_PRODUCT_KEY`); si `sendByEmail` manda correo real en test; si test exige CSD cargado.
- Si el timbrado falla, **el pago sigue PAID** y `invoice.status = 'FAILED'` con "Reintentar". Jamás revertir un pago por la factura.

---

## 8. Datos (Firestore)

### 8.1 Colecciones
```
counters/sales             { next: number }                         // numRef 1..9_999_999
sales/{saleId}             Sale (privado: incluye datos fiscales)
publicSales/{saleId}       { status, amount, concept, qrString, expiresAt, mode, invoiceLinkToken? }  // lo que ve /cobro
webhookEvents/{webhookId}  { type, receivedAt, saleId?, result }    // idempotencia
invoiceRequests/{token}    { saleId, createdAt, expiresAt, usedAt? } // Modo B
```

### 8.2 Tipos
```ts
type SaleMode = 'VENDOR' | 'RESTAURANT';
type SaleStatus = 'PENDING' | 'PAID' | 'EXPIRED' | 'AMOUNT_MISMATCH';
type InvoiceStatus = 'NOT_REQUESTED' | 'PENDING' | 'ISSUED' | 'FAILED';

interface Sale {
  id: string; numRef: string; mode: SaleMode;
  concept: string; amount: number; status: SaleStatus;
  codiQrId?: string; pnTransactionId?: string;
  createdAt: Timestamp; expiresAt: Timestamp; paidAt?: Timestamp;
  peyTransactionId?: string; paidAmount?: number; extraPayments?: number; // pagos repetidos al mismo QR
  customer?: { legalName: string; taxId: string; taxSystem: string; zip: string; email: string; cfdiUse: string };
  invoice: { status: InvoiceStatus; providerId?: string; uuid?: string; verificationUrl?: string; error?: string; attempts?: number; issuedAt?: Timestamp; emailedAt?: Timestamp; emailError?: string }; // sin pdfUrl: el enlace de Facturapi es temporal
}
```

### 8.3 Reglas de negocio
- `numRef` se reserva con **transacción** sobre `counters/sales`; `String(n)`, máx. 7 dígitos.
- Al crear el cobro se manda `metadata: { saleId }`. En el webhook: buscar por `externalMetadata.saleId`; si falta, por `numRef` (+ `codiQrId`).
- `markPaid` es idempotente: venta ya `PAID` + otro pago = `extraPayments++` y alerta en el panel, **sin facturar doble**.
- Monto distinto al esperado → `AMOUNT_MISMATCH`, no se factura, alerta.
- Ventas vencidas se calculan por `expiresAt` en lectura (sin cron); el panel las muestra como "Vencida".

### 8.4 Política de datos (conservadora hasta que pey confirme)
- **No guardar** de `metadata`: `clabe`, `bankCode`, `accountType`, `trackingKey`.
- Sí: `transactionId`, `amount`, `datePaid`, `codiQrId`, `numRef`, `type`.
- `webhookEvents` sin payload crudo. Logs sin datos personales ni fiscales.

### 8.5 Security rules
- Cliente: `allow write: if false` en todo. `sales`: lectura solo de la cuenta que la creó (`createdBy == request.auth.uid`); la consulta del panel **debe** llevar `where("createdBy", "==", uid)` (`src/lib/sales/panel-query.ts`) y usa el índice compuesto de `firestore.indexes.json`. `publicSales`: lectura pública por id (sin datos fiscales), sin listar. Resto: sin acceso de cliente.
- Las rutas del servidor (Admin SDK) repiten la regla: `verify`, `invoice/retry` e `invoice/download` llaman `requireOwnSale` y responden 404 si la venta es de otra cuenta.
- Pruebas: `npm run test:rules` (emulador de Firestore; requiere `firebase-tools` y Java). Publicar: `firebase deploy --only firestore:rules,firestore:indexes`.

---

## 9. Producto: pantallas, API y UX

### 9.1 Páginas
| Ruta | Acceso | Qué hace |
|---|---|---|
| `/` | Público | Landing de una pantalla: problema → cómo funciona (3 pasos) → "Ver demo" |
| `/login` | Público | Firebase Auth; en `DEMO_MODE` muestra las credenciales demo |
| `/panel` | Vendedor | Conciliación en vivo: KPIs del día (cobrado, pendiente, vencido), lista con estado de pago y de factura, alertas |
| `/panel/ventas/nueva` | Vendedor | **Modo A**: concepto, monto, datos fiscales (RFC, razón social, régimen, CP, uso CFDI, email) → `/cobro/[id]` |
| `/panel/mesa` | Vendedor | **Modo B**: concepto + monto → QR para la mesa |
| `/cobro/[saleId]` | Público | QR grande, monto, concepto, cuenta regresiva, estado en vivo; al pagar, transición a "Pagado ✅"; Modo B muestra "Pide tu factura" |
| `/factura/[token]` | Público | **Modo B**: datos fiscales del cliente → timbra → descarga |
| `/ayuda/codi` | Público | Cómo activar CoDi en tu app bancaria y qué esperar |

### 9.2 API (Route Handlers)
| Ruta | Auth | Qué hace |
|---|---|---|
| `POST /api/sales` | ID token Firebase | zod → reserva `numRef` → `POST /codi/qr` → guarda `sales` + `publicSales` → `{ saleId }` |
| `POST /api/sales/[id]/verify` | Vendedor | Una consulta a `GET /transaction/codi/qr/{id}` |
| `POST /api/sales/[id]/invoice/retry` | Vendedor | Reintenta timbrado |
| `POST /api/sales/[id]/push` | Vendedor | (P2) Cobro por push |
| `POST /api/webhooks/pey` | Firma | Sección 9.3 |
| `POST /api/invoice-requests/[token]` | Token un solo uso | Modo B: timbra y marca usado |
| `GET /api/health` | Público | `{ ok, env: { pey: bool, firebase: bool, facturapi: bool } }` (solo booleans, nunca valores) |

### 9.3 Webhook
```ts
// Sin `export const runtime`: Cache Components lo prohíbe y Node.js ya es el default.
import { Webhook } from 'standardwebhooks';

export async function POST(req: Request) {
  const raw = await req.text();
  let event: PeyPaymentEvent;
  try {
    event = new Webhook(env.PEY_WEBHOOK_SECRET).verify(raw, Object.fromEntries(req.headers)) as PeyPaymentEvent;
  } catch { return new Response('invalid signature', { status: 401 }); }
  // 1) create() webhookEvents/{webhook-id}; si existe → 200.
  // 2) Solo codi.qr.payment_received | codi.pn.payment_received; otros → 200 + log.
  // 3) Localizar venta. 4) markPaid en transacción (8.3). 5) Modo A → timbrar; Modo B → invoiceRequest.
  return new Response('ok');
}
```
Tests (firmando con `new Webhook(secret).sign(...)`): firma inválida, duplicado, monto distinto, venta inexistente, doble pago, Modo A dispara factura, Modo B crea token.

### 9.4 UX y copy
- `/cobro/[id]` se diseña para pantalla y video: QR ≥ 280 px, monto enorme, contraste alto, transición de pago clara (≤ 600 ms, respeta `prefers-reduced-motion`).
- El panel cambia "Pendiente → Pagada" sin recargar, con un resaltado breve de la fila.
- Glosario: **Cobrar**, **Pendiente**, **Pagada**, **Vencida**, **Monto distinto**, **Factura enviada**, **Factura pendiente**, **Reintentar factura**, **Verificar pago**. Montos con `Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' })`.
- Errores en español y accionables ("La cuenta de cobro aún no está activa. Usa la cuenta de pruebas o espera la activación.").

---

## 10. Variables de entorno

`.env.example` en el repo (sin valores); `.env*` en `.gitignore`. Validación con zod en `src/env.ts`.
```
PEY_API_KEY=
PEY_API_BASE=https://api.pey.mx
PEY_WEBHOOK_SECRET=
FACTURAPI_KEY=
FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
NEXT_PUBLIC_APP_URL=
DEMO_MODE=true
```
- Solo `NEXT_PUBLIC_*` llega al navegador.
- En Vercel, **Diego** captura los valores (Preview y Production). El agente `cloud` puede verificar que existan con el MCP de Vercel, **sin descifrarlos**.

---

## 11. Setup

### 11.1 Local (PowerShell, Diego / Claude Code)
```powershell
node -v; git --version            # Node 22+
git clone https://github.com/<owner>/cuadralo.git
Set-Location cuadralo
npm install
Copy-Item .env.example .env.local # llenar a mano
npm run dev
```
Webhook en local: `npx cloudflared tunnel --url http://localhost:3000` (o `ngrok http 3000`) y registra `https://<túnel>/api/webhooks/pey` en la key **de pruebas**.

### 11.2 Andamiaje inicial (hecho en H1; referencia)
> shadcn/ui: `components.json`, `src/lib/utils.ts` y `Button` ya están. El agente `cloud` no alcanza `ui.shadcn.com`, así que **los componentes nuevos se agregan desde la compu de Diego** (`npx shadcn@latest add card badge …`) o se escriben a mano siguiendo el mismo patrón.
```powershell
npx create-next-app@latest cuadralo --typescript --tailwind --eslint --app --src-dir --import-alias "@/*"
Set-Location cuadralo
npm i firebase firebase-admin standardwebhooks qrcode zod facturapi
npm i -D @types/qrcode vitest @vitest/coverage-v8 @playwright/test
npx shadcn@latest init
```
Scripts en `package.json`: `dev`, `build`, `start`, `lint`, `typecheck` (`tsc --noEmit`), `test` (`vitest run`), `e2e` (`playwright test`), `shots` (capturas de pantallas clave en `artifacts/shots/` para la crítica de diseño).

### 11.3 Estructura
```
src/
  app/(public)/{page.tsx, cobro/[saleId], factura/[token], ayuda/codi}
  app/(auth)/login
  app/panel/{page.tsx, ventas/nueva, mesa}
  app/api/{sales, sales/[id]/verify, sales/[id]/invoice/retry, webhooks/pey, invoice-requests/[token], health}
  components/{ui (shadcn), cuadralo (QrPanel, StatusPill, Money, SaleRow, KpiCard)}
  lib/pey/{client.ts, types.ts}
  lib/invoices/{provider.ts, facturapi.ts}
  lib/firebase/{admin.ts, client.ts}
  lib/sales/service.ts
  styles/tokens.css
  env.ts
tests/  e2e/  docs/{plans, decisions, design}
STATUS.md  TASKS.md  THIRD_PARTY.md  TESTING.md  README.md
```

---

## 12. Definición de "hecho" (verificación)

Ninguna tarea se reporta como terminada sin evidencia:
1. `npm run lint` y `npm run typecheck` sin errores.
2. `npm test` verde (y tests nuevos para la lógica tocada).
3. `npm run build` exitoso.
4. Para UI: `npm run shots` y revisión con `design:design-critique` (capturas en el PR).
5. Preview de Vercel desplegado y abierto: la ruta afectada responde y `/api/health` reporta `true` en lo esperado.
6. Para lo que toca pey: un ciclo real (crear QR → pagar $0.01 → webhook → estado PAID) visto en logs o en pantalla. Si no se pudo correr, se dice explícitamente en `STATUS.md`; no se da por bueno.

---

## 13. Hitos (fechas reales; hoy es 5 dic)

| # | Hito | Hecho cuando… | Carril | Fecha |
|---|---|---|---|---|
| H1 | Andamiaje | Repo, Next.js, Tailwind, shadcn, env validation, Firebase admin/client, `/api/health`, deploy en Vercel con link | cloud | 5 dic |
| H2 | Dirección y sistema de diseño | `direction.md`, tokens, componentes base, landing y layout del panel | cloud | 5–6 dic |
| H3 | **Cobro QR real** | `/panel/ventas/nueva` → `POST /codi/qr` → `/cobro/[id]` con QR desde `qrString` | local (prueba) + cloud (UI) | 6 dic |
| H4 | **Webhook real** | Firma, idempotencia, `markPaid`, `/cobro/[id]` a ✅ en vivo; tests verdes | cloud (código + tests) → local (prueba real) | 7 dic |
| H5 | Panel de conciliación | KPIs, lista en vivo, alertas, verificar pago | cloud | 7–8 dic |
| H6 | CFDI Modo A | Facturapi test: timbrado al pagar, PDF/XML, fallo y reintento | local (llave) + cloud | 8 dic |
| H7 | Modo B | `/panel/mesa`, "Pide tu factura", `/factura/[token]` | cloud | 9 dic |
| H8 | Key de Diego | Demo en producción cobrando a Banamex (cuando esté ACTIVE) | local + Diego | 9–10 dic |
| H9 | Pulido y accesibilidad | Crítica de diseño y a11y sin hallazgos altos; `/ayuda/codi` | cloud | 10 dic |
| H10 | Entregables | README, `TESTING.md`, `THIRD_PARTY.md`, guion y grabación del video | ambos + Diego | 14 dic |

Si H3 o H4 se atoran, **todo lo demás se pausa** hasta destrabarlos: sin ese ciclo no hay proyecto válido.

---

## 14. Entregables (sección 10 de las reglas)

- [ ] Nombre y descripción (≤ 500 palabras) que expliquen explícitamente el uso del API de pey.
- [ ] Demo pública con link; credenciales de prueba si hay login.
- [ ] Video ≤ 3 min: problema (primeros segundos) → cobro CoDi completo → reacción del sistema.
- [ ] `THIRD_PARTY.md`: Next.js, React, Tailwind, shadcn/ui, Firebase, standardwebhooks, qrcode, zod, Facturapi, Vitest, Playwright y cualquier código previo del equipo.
- [ ] `TESTING.md` (≤ 1000 palabras).
- [ ] Lista final de integrantes igual a la del portal.

---

## 15. Equipo

- **Diego Rodriguez Alvarez** — representante y titular de las credenciales de pey. TypeScript, React Native/Expo, Firebase, Zustand.
- **Silvestre** — experiencia automatizando facturación (C#). Si se reutiliza algo suyo, se declara en `THIRD_PARTY.md`.

---

## 16. Pendientes de confirmar

- `TODO(confirm)` pey: reintentos/timeout de webhooks; lista oficial de datos no almacenables.
- `TODO(confirm)` Facturapi: si test timbra ante el SAT; métodos de envío por correo y PDF/XML.
- `TODO(confirm)` `payment_form` para CoDi (propuesta `03`) y `product_key` de demo.
- Activación de la cuenta CoDi Banamex de Diego.
- Activación de CoDi en la app BBVA de Diego (para pagar los QR de prueba).
