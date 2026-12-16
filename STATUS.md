# STATUS — Cuádralo

Una entrada por sesión, la más reciente arriba.

---

## 2026-12-15 CDMX (noche) · cloud · Entregables finales (rama `cloud/entregables-finales`)

- Código congelado (Diego). Solo documentación.
- `docs/entregables/`: descripción (496/500) e instrucciones (972/1000) al día con lo que hay en `main` (historial día/semana/mes, PDF/XML/Reenviar/Reintentar, "Pide tu factura" en `/cobro`, registro con solo el equipo cobrando, `/privacidad`), sin marcas `[PENDIENTE]`. Guion del video repartido entre Diego y Silvestre. `README.md` con qué va en cada campo de pey.build y la lista "Antes de enviar" (qué frase borrar si una prueba falla).
- `TESTING.md` y `THIRD_PARTY.md` copiados a la raíz. `THIRD_PARTY.md` agrega `@firebase/rules-unit-testing`.
- **Falta:** las pruebas en producción, el video, repo público y el envío (ver `TASKS.md`).

---

## 2026-12-15 CDMX (noche) · cloud · Headers de seguridad (rama `cloud/headers-seguridad`)

- Diego pidió los headers de seguridad que salieron en la revisión de seguridad.
- `src/lib/http/security-headers.ts` + `headers()` en `next.config.ts`, para todas las rutas: CSP corta (`frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` sin cámara, micrófono ni ubicación, y HSTS.
- La CSP no toca `script-src` ni `connect-src`: así siguen funcionando los scripts de Next.js, Firebase Auth y Firestore. Una CSP completa necesita nonces por request; queda para después del hackatón.
- Verificación local: lint ✅, typecheck ✅, test ✅ (156 passed, 9 skipped), build ✅, headers vistos con `next start` en `/`, `/login`, `/cobro/[id]` y `/api/health`.

---

## 2026-12-14 CDMX (noche) · cloud · Aviso de privacidad (rama `cloud/aviso-privacidad`, sale de `cloud/registro-cuentas`)

- Diego pidió el aviso de privacidad que exige la regla 16 del hackatón (y la cláusula 9 de los Términos del API de pey: el equipo es responsable de los datos de quien paga; pey es encargado).
- Nueva página pública `/privacidad` (contenido del art. 15 de la LFPDPPP 2025): responsable, datos que guardamos (cuenta, venta, datos fiscales), finalidades, encargados (pey, Facturapi en modo de prueba, Firebase, Vercel), derechos ARCO, conservación, datos de prueba y cambios.
- Links: debajo de "Crear cuenta" en `/registro`, debajo de "Enviar mi factura" en `/factura/[token]` y en el pie de la página de inicio.
- `src/lib/privacy.ts` guarda los correos de contacto (los de Diego y Silvestre, por decisión de Diego) y la fecha.
- Prueba unitaria que avisa si cambian los campos fiscales guardados (hay que actualizar el aviso) y prueba e2e de la página y sus links.
- Verificación local: lint ✅, typecheck ✅, test ✅ (152 passed, 9 skipped), build ✅ (`/privacidad` estática).

---

## 2026-12-14 CDMX (madrugada) · cloud · Registro de cuentas (rama `cloud/registro-cuentas`)

**Quedó (en PR, sin fusionar)**
- `/registro`: correo, contraseña (mín. 8) y confirmación, con el estilo actual. Firebase crea la cuenta en el navegador (`createUserWithEmailAndPassword`), deja la sesión abierta y manda al panel (respeta `?next=/panel/...`).
- `/login` tiene "¿Aún no tienes cuenta? Crea una" y `/registro` tiene "¿Ya tienes cuenta? Entra"; los dos conservan `next`.
- Mensajes en español en `src/lib/auth/messages.ts` (los del login se movieron ahí sin cambiar el texto): correo ya registrado, correo inválido, contraseña débil, registro apagado en Firebase, sin conexión. Validación antes de llamar a Firebase; el foco va al primer campo con error.
- Una cuenta nueva solo ve sus propias ventas (reglas y consulta por `createdBy`, sin cambios).
- **Ojo:** pey y Facturapi usan las llaves del equipo; con `SELLER_EMAILS` vacío, cualquier cuenta nueva cobraría a la cuenta de la Integradora. Diego carga `SELLER_EMAILS` en Vercel (ver `docs/setup/firebase-y-vercel.md` paso 4).
- Diego decidió: **solo el equipo cobra** (`SELLER_EMAILS`). Una cuenta fuera de la lista ve en `/panel`, Nueva venta y Cobro en mesa el aviso "Conecta tu cuenta de pey para empezar a cobrar" con el botón deshabilitado ("Próximamente"), y el botón de cobrar queda deshabilitado. No hay ninguna conexión real con pey por negocio.
- `GET /api/me` → `{ canCharge }` (sesión obligatoria); `requireSession` / `sellerCanCharge` en `src/lib/auth/seller.ts`, regla pura en `src/lib/auth/charge-access.ts`.
- Tests nuevos: `tests/auth-messages.test.ts`, `tests/charge-access.test.ts`; e2e de humo para los enlaces y la validación de `/registro` y para `/api/me` sin sesión.
- Verificación: lint ✅, typecheck ✅, test ✅ (149; los 9 de reglas se saltan sin emulador), build ✅. e2e no se corrió aquí (no hay Chromium en el contenedor); lo corre el CI.

**Falta:** crear una cuenta real en el preview y entrar al panel con ella.

---

## 2026-12-14 CDMX (madrugada) · cloud · Ventas por semana y por mes (rama `diego/historial-semana-mes`)

**Quedó (en PR, sin fusionar)**
- `/panel`: arriba del selector de días hay un interruptor **Día / Semana / Mes** con el mismo estilo de relieve. Semana va de lunes a domingo; se listan las últimas 5 semanas y los últimos 3 meses (los días siguen siendo 30).
- Cada semana o mes muestra lo mismo que un día, sumado: cobrado, pendiente, vencido, ventas, facturas, alertas y la lista; en la lista cada venta dice su día además de la hora.
- Si la semana o el mes actual no tiene ventas, el panel abre en la última que sí tuvo, igual que con los días.
- La consulta de Firestore es la misma (solo empieza antes, al inicio del mes de hace dos meses), así que el índice `createdBy` + `createdAt` que ya existe la cubre: **sin índice nuevo ni cambio de reglas**.
- Lógica en `src/lib/sales/summary.ts` (`periodStart`, `addPeriods`, `digestPeriods`, `defaultPeriod`, `panelHistoryStart`); tests nuevos, también corridos con `TZ=America/Monterrey` y `TZ=Pacific/Auckland`.
- Verificación: lint ✅, typecheck ✅, test ✅ (140; los 9 de reglas se saltan sin emulador), build ✅.

**Falta:** verlo en el preview con la cuenta demo (el agente cloud no entra al panel con sesión).

---

## 2026-12-14 CDMX (madrugada) · cloud · Reenviar sin acción en el ejemplo (rama `diego/reenviar-demo`)

**Quedó (en PR, sin fusionar)**
- En el ejemplo de la página principal, el botón "Reenviar" que agregó el PR 33 se puede presionar pero no hace nada, igual que PDF y XML. El "Reenviar" real del panel no cambia, ni cómo se ven las filas.

---

## 2026-12-14 CDMX (madrugada) · silvestre (con Claude) · Reenviar factura (rama `silvestre/reenviar-factura`)

**Quedó (en rama, sin PR)**
- Panel: botón **Reenviar** junto a PDF y XML en ventas con factura timbrada (`InvoiceActions`). Confirma con el correo enmascarado ("c•••@dominio.com").
- `/factura/[token]`: "¿No te llegó? Reenviar a mi correo" debajo de las descargas. Funciona aunque el link ya se haya usado, dentro de la misma ventana de 30 días de las descargas.
- `resendInvoiceEmail` en `src/lib/invoices/service.ts`: solo facturas `ISSUED`, solo al correo guardado con los datos fiscales (nunca uno que venga en la petición), una vez cada **15 minutos** por venta (`invoice.resentAt` en transacción). No re-timbra ni toca el pago. Si el envío falla no se guarda `emailError` (el primer correo pudo haber llegado); el botón muestra el error. Si sale bien, limpia `emailError`.
- Rutas: `POST /api/sales/[id]/invoice/resend` (vendedor dueño de la venta) y `POST /api/invoice-requests/[token]/resend` (mismo permiso que las descargas). 429 con `Retry-After` mientras corre la espera. Al cliente no se le muestra el error de Facturapi.
- Toca archivos del carril de Diego: `invoice-actions.tsx` y `src/lib/invoices/**`.
- Verificación: lint ✅, typecheck ✅, test ✅ (135), build ✅. e2e no se corrió en local (lo corre el CI).

**Falta:** probarlo en el preview con una factura de prueba real (Facturapi en modo test) y con un correo propio, no de clientes.

---

## 2026-12-14 CDMX (madrugada) · cloud · Tres ajustes (rama `diego/ajustes-finales`)

**Quedó (en PR, sin fusionar)**
- En el panel, el logo se oscurece al pasar el cursor.
- "Salir" ahora lleva a la página principal en vez del login.
- En el ejemplo de la página principal, los botones PDF y XML se pueden presionar pero no hacen nada (antes abrían una pestaña en blanco y pedían iniciar sesión). Las filas no cambian de forma.

---

## 2026-12-14 CDMX (madrugada) · cloud · Estilo suave (rama `diego/estilo-suave`)

**Quedó (en PR, sin fusionar)**
- Diego eligió la dirección "Suave" de los tres mockups, con la fuente y los colores de su sistema de diseño v1.0: Inter y Plus Jakarta Sans; Deep Navy, Electric Teal, Fresh Green, Slate y Off-White.
- Tarjetas, KPIs, encabezado del panel y cajas de `/cobro`, `/factura`, mesa y ayuda ahora salen del fondo con sombra doble; botones y campos más redondos; botón principal con el degradado del logo en tonos que pasan contraste.
- No se tocaron las filas de ventas (`sale-row.tsx`) ni la vista previa del libro en inicio. No se agregó nada de lo que Diego tachó (menú lateral, estatus SAT, alertas de error, botón "Timbrar factura").

---

## 2026-12-14 CDMX (madrugada) · cloud · Relieve y logo oficial (rama `diego/relieve-logo`)

**Quedó (en PR, sin fusionar)**
- Logo oficial del equipo en toda la app: cuadros encimados con palomita (PNG transparente recortado del archivo de Diego) y "CUÁDRALO" en azul marino; en inicio y login va con "Que no te metan goles". `icon.png`, `favicon.ico` y `apple-icon.png` salen del mismo dibujo (se quitó `icon.svg`).
- Cuatro detalles de relieve inspirados en ejemplos de neumorfismo, sin bajar contraste: botones con sombra que se hunde al presionar; interruptor para "Facturar al cliente en cuanto pague"; anillo de cuenta regresiva junto a "Vence en" en `/cobro`; selector de días del panel como grupo segmentado con palomita.
- Todo el movimiento respeta `prefers-reduced-motion`. Sin cambios de textos de flujo, rutas ni lógica.
- Verificación: lint ✅, typecheck ✅, test ✅ (126, ya con el PR 29 de main), build ✅.

**Falta:** revisarlo en el preview con la cuenta demo, en compu y celular.

---

## 2026-12-13 CDMX (noche) · cloud · Reglas de Firestore (rama `diego/reglas-firestore`)

**Quedó (en PR, sin fusionar)**
- `sales`: antes cualquier cuenta con sesión podía leer todas las ventas (RFC, razón social, correo). Ahora solo la cuenta que creó la venta (`createdBy`). `publicSales` sigue legible por id y sin listar; lo demás sigue cerrado.
- `/panel` consulta `createdBy == uid` + rango de `createdAt` (`panelSalesQuery`). Necesita el índice compuesto nuevo de `firestore.indexes.json`.
- `verify`, `invoice/retry` e `invoice/download` responden 404 si la venta es de otra cuenta (`requireOwnSale`).
- Pruebas de reglas con emulador (`npm run test:rules`, 9) y de `isSaleOwner`. Con las reglas viejas fallan 2.
- Verificación: lint ✅, typecheck ✅, test ✅ (126 + 9 de reglas), build ✅.

**Falta:** Diego publica reglas e índice (`firebase deploy --only firestore:rules,firestore:indexes`) y prueba login demo, panel con historial, `/cobro` y `/factura`. Cada cuenta ve solo sus ventas: la cuenta demo no ve las que se hicieron con otra cuenta.

---

## 2026-12-14 CDMX (madrugada) · cloud · Pulido visual (rama `diego/pulido-ui`)

**Quedó (PR 28, ya en main)**
- Logo: cuadro de tinta relleno con palomita verde (`LogoMark`), wordmark más apretado. Mismo dibujo en `icon.svg`, `favicon.ico` (16/32/48) y `apple-icon.png`. Se quitaron los SVG de plantilla de `public/`.
- `/cobro`: al pagar, la tarjeta entra como sello, la palomita se dibuja y el pill crece un poco (≤ 600 ms en total). Vencido y monto distinto llevan ícono. Carga con el logo que respira.
- Panel: la fila que cambia a Pagada lleva una regla verde a la izquierda y el pill crece; transiciones en la navegación. "Cargando tu panel…" con el mismo indicador.
- Botones: hover de tinta más claro (no translúcido), se hunden 1 px al presionar, `outline` como hoja blanca, `pending` con spinner en Entrar, Cobrar, Cobrar la cuenta y Enviar mi factura. Cursor de mano en todos los controles (Tailwind v4 lo quita).
- Campos: un solo estilo (`ui/field.ts`) con hover, foco, error y deshabilitado para login, nueva venta, mesa y factura.
- Todo el movimiento respeta `prefers-reduced-motion`. Sin cambios de textos de flujo, rutas ni lógica.
- Verificación: lint ✅, typecheck ✅, test ✅ (124), build ✅.

**Falta:** capturas (`npm run shots`) y revisión en el preview con la cuenta demo, en compu y celular; el agente cloud no pudo bajar Chromium para las capturas.

---

## 2026-12-13 CDMX (noche) · cloud · Historial de ventas por día (rama `diego/historial-por-dia`)

**Quedó (en PR, sin fusionar)**
- `/panel` ahora muestra las ventas de los últimos 30 días agrupadas por día local: selector de días ("Hoy", "Ayer", fecha corta) con lo cobrado y las alertas de cada día.
- Si hoy no hay ventas, el panel abre en el último día con ventas (con un aviso); al registrar una venta hoy, cambia solo a hoy. "Hoy" siempre está en el selector.
- Resumen del día elegido: tarjetas de cobrado, pendiente y vencido, más ventas, facturas enviadas, facturas con error, pagadas sin factura pedida, monto distinto y pagos repetidos. Las alertas y la lista son las del día elegido.
- Lógica en `src/lib/sales/summary.ts` (`digestDays`, `defaultDay`, `addDays`, conteos de factura en `summarizeSales`) con tests nuevos.
- Firestore: la consulta sigue siendo un rango sobre `createdAt` con `orderBy` del mismo campo; no necesita índice compuesto ni cambio de reglas.
- Tarea pasada de Silvestre a Diego en `TASKS.md`.
- Verificación: lint ✅, typecheck ✅, test ✅ (124), build ✅.

**Falta:** verlo en el preview con la cuenta demo (el agente cloud no puede entrar al panel con sesión); capturas para la crítica de diseño.

---

## 2026-12-13 CDMX · cloud · Factura en `/cobro` y en el panel (rama `diego/factura-cobro-panel`)

**Quedó (en PR, sin fusionar)**
- `/cobro/[saleId]`: al pagar una venta de mesa (`RESTAURANT`) con `invoiceLinkToken`, se muestra `<InvoiceRequestLink>` ("Pide tu factura").
- "Verificar pago" (`verify.ts` + su route) ahora llama `onPaidRestaurant` igual que el webhook; si falla, la venta sigue pagada. Tests nuevos en `tests/verify.test.ts`.
- Panel: `<InvoiceActions>` en cada venta: "Reintentar factura" si `FAILED`; PDF y XML si `ISSUED`; aviso si el correo de la factura falló (`emailError`).
- `THIRD_PARTY.md`: código previo "Ninguno" (no se usó el C# de Silvestre). La postulación se movió al mar 15, 23:59 (dicho por Diego).
- `TASKS.md`: tarea nueva para Silvestre, historial de ventas por día con resumen.
- Congelar código pasa al **mar 15, 15:00** (aprobado por Diego el 13 dic), con este orden: terminar funcionamiento → pulir UI (colores, animaciones, logos) → repetir pruebas pendientes en producción → congelar, video y envío (mar 15, 20:00).

**Falta:** probar en producción el ciclo de Modo B, "Reintentar factura" y la descarga de PDF/XML; hasta entonces siguen las marcas `[PENDIENTE]` en los entregables.

## 2026-12-10 21:45 CDMX · cloud · Entregables al día tras PRs 19–24 (rama `claude/project-thread-86dv1f`)

**Quedó:** `docs/entregables/` (descripción, `TESTING.md`, `THIRD_PARTY.md`, guion, checklist) sin marcas de lo que ya funciona en producción (cobro real, webhook, panel en vivo, factura de prueba, validación de RFC, `/ayuda/codi`, Modo B construido). Conteos: descripción 497/500, instrucciones 996/1000. `THIRD_PARTY.md` agrega `jose` y GitHub Actions. Nueva tarea en `TASKS.md`: pulir UI/UX antes de la entrega. Solo documentación.

**Fechas:** Diego confirmó que la entrega se movió al **mar 15 dic, 23:59**. Cambiado en `CLAUDE.md`, `TASKS.md`, `docs/entregables/README.md` y `docs/setup/equipo-git.md`. Congelar código pasa a **lun 14, 18:00** (un día antes, como antes) y la meta de envío a **mar 15, 20:00**. La fecha de resultados (antes 14 dic) queda por confirmar.

**Sigue marcado:** link "Pide tu factura" en `/cobro`, "Verificar pago" contra pey real, botón "Reintentar factura" en el panel, `DEMO_MODE` en Vercel, publicar `firestore.rules`, cobro real de $0.01 el día de la entrega, video, link del repo y la pregunta abierta del código en C# de Silvestre.

## 2026-12-10 02:30 CDMX · silvestre (con Claude) · H9 accesibilidad adelantada (`silvestre/h9-a11y`, `silvestre/h9-a11y-cobro`)

**Quedó (en PRs, falta fusionar con merge commit)**
- PR 23 `silvestre/h9-a11y-cobro` (archivos de Diego, desde `main`): `/cobro` anuncia solo el cambio de estado (no la cuenta regresiva), tiene `h1`, QR de 300 px en celulares de 390 px; contraste del texto de "Pago recibido"; anillo de foco sólido en el header del panel; `EmptyState` con `h2`.
- `silvestre/h9-a11y` (encima de los PRs 20 y 22): foco al primer campo con error en nueva venta, mesa y `/factura`; pistas y errores ligados a cada campo; `aria-required`; contraste en "Factura enviada"; error de `/login` ligado a los campos. Reporte en `docs/design/a11y-review-h9.md`.
- axe-core: de 1 serio y 3 moderados a 0 en las 9 vistas revisadas.

**Falta**
- Prueba en celular real (Android e iOS) de `/cobro`, `/factura` y `/ayuda/codi`, sobre producción.
- Orden de merge: 19 → 20 → 21 → 22 → este PR. El 23 es independiente.

## 2026-12-10 02:00 CDMX · silvestre (con Claude) · H6 validación + H7 Modo B (PRs 19, 20 y `silvestre/h7-factura`)

**Quedó (en PRs, falta fusionar con merge commit)**
- PR 19 `silvestre/h6-rfc`: `src/lib/invoices/validation.ts` (RFC física/moral con fecha, régimen ↔ persona, uso CFDI ↔ régimen, CP, sin "S.A. de C.V.") conectado en `/panel/ventas/nueva`.
- PR 20 `silvestre/h7-mesa`: `/panel/mesa` crea ventas `RESTAURANT` (concepto "MESA n") y abre `/cobro/[id]`.
- `silvestre/h7-factura`: `onPaidRestaurant` crea `invoiceRequests/{token}` (24 h) y `publicSales.invoiceLinkToken`; `POST /api/invoice-requests/[token]` (+ `/download`); `/factura/[token]`; `<InvoiceRequestLink token />`; regla en `firestore.rules`; tests.

**Falta**
- Diego: montar `<InvoiceRequestLink token={sale.invoiceLinkToken} />` en `/cobro/[saleId]` cuando `mode === "RESTAURANT"` y está pagada; pasar `onPaidRestaurant` también en "Verificar pago" (`verify.ts` + su route).
- Diego: publicar `firestore.rules` en la consola de Firebase.
- Ciclo real de Modo B no probado: mesa $0.01 → pagar → link → RFC → CFDI de prueba al correo.

## 2026-12-09 · cloud · Reparto v2 (rama `claude/project-thread-7snb6u`)

**Quedó:** `TASKS.md` → "Reparto v2": lo hecho al mar 8 (cobro real, webhook, panel, Verificar pago, facturas de prueba), carriles nuevos por archivo y plan del mar 8 al sáb 12. Diego: factura en el panel, pulido de `/cobro`, H8, entregables y video. Silvestre: validación de RFC, Modo B completo, e2e y pasada final de a11y. PR 17 (CI) fusionado. Solo documentación.

---

## 2026-12-08 19:50 CDMX · silvestre (con Claude) · CI en GitHub Actions (rama `silvestre/ci-checks`)

**Quedó**
- `.github/workflows/ci.yml`: en cada PR y push a `main`, Node 22 → `npm ci`, `lint`, `typecheck`, `test`, `build`, Playwright Chromium y `npm run e2e` (smoke + ayuda, móvil y escritorio). Si falla, sube `test-results/` como artefacto.
- **Sin secretos ni env vars dummy.** Sin llaves, `/api/sales` responde 401 y `/api/webhooks/pey` 503 antes de llamar a nada; el CI nunca toca pey, Facturapi ni Firestore reales.
- Verificación local sin `.env.local`: lint ✅, typecheck ✅, test ✅ (81), build ✅, e2e ✅ (16).

**Siguiente:** que Diego marque el check `CI / Lint, types, tests, build, e2e` como requerido en la protección de `main` (Settings → Branches), si quiere bloquear merges en rojo.

---

## 2026-12-09 · cloud · H5 Verificar pago (rama `claude/project-thread-03ic92`)

**Quedó**
- `POST /api/sales/[id]/verify` → `{ status, result, checkedPey }`. Una sola consulta a `GET /transaction/codi/qr/{id}` por clic; si la venta ya no está `PENDING` no llama a pey. Enfriamiento de 15 s por venta guardado en Firestore (`lastVerifiedAt`, en transacción), así dos pestañas no gastan dos llamadas. 429 local con `Retry-After`.
- Mismo `applyPayment` que el webhook. Nuevo resultado `ALREADY_APPLIED`: si el webhook y "Verificar pago" reportan la misma transferencia, no cuenta como pago extra ni factura doble (match por id de transacción; si uno de los dos vino de "Verificar pago", también por segundo de pago + monto). Se guarda `paidVia: WEBHOOK | VERIFY`.
- Botón "Verificar pago" (44 px) en filas pendientes del panel (también si ya se ven "Vencida") y en `/cobro/[id]` solo para el vendedor con sesión. Mensaje en `role="status"`.
- Verificación: lint ✅, typecheck ✅, test ✅ (81), build ✅.

**No confirmado** (`TODO(confirm)`)
- Que `items[].id` de la consulta sea el mismo `transactionId` del webhook, y que `datePaid` venga en segundos. La forma de la respuesta sale de CLAUDE.md §6.4; el openapi.json no la detalla.
- No se ha corrido contra pey real: falta un clic en el preview con una venta pagada cuyo webhook no llegó (o desactivando el webhook un momento).

---

## 2026-12-08 · cloud · Reparto de tareas Diego / Silvestre (rama `claude/project-thread-7snb6u`)

**Quedó**
- `TASKS.md` → "Reparto 8–12 dic": carriles por archivos (Diego: cobro, panel, demo, entregables; Silvestre: factura, Modo B, CI, e2e, a11y), contratos entre carriles, nombres de rama y plan día por día con los pendientes de Diego (pey, env vars, webhook, postulación, contactos, decisión del código C#, visibilidad del repo).
- `docs/setup/equipo-git.md` §5 apunta al reparto.
- Solo documentación; no toca `src/`.

**Ojo:** el 12 dic es **sábado**. Congelar código vie 11 a las 18:00.

---

## 2026-12-08 · cloud · Integración para trabajar en equipo (rama `claude/project-thread-vocu8q`)

**Quedó**
- Una sola rama con todo lo abierto: H4 (#4, webhook + arreglo de login), H6 (#6, Facturapi), H9 (#5, ayuda CoDi + a11y) y H10 (#3, entregables) fusionados sobre `main`. Conflictos solo en `STATUS.md`, `TASKS.md` y `e2e/shots.spec.ts` (se conservaron ambos lados).
- Webhook conectado a `issueInvoiceForSale` con `after()` (responde 2xx a pey y timbra después).
- Login: el cleanup de `pending` pasa a `useLayoutEffect` (plan acordado del bug de Activity).
- `docs/setup/equipo-git.md`: clonar/actualizar en PowerShell, `.env.local`, convención de ramas y PRs.
- Verificación: lint ✅, typecheck ✅, test ✅ (60), build ✅, e2e ✅ (16, con `PW_CHROMIUM_PATH`).
- Revisión de secretos en todo el historial: sin llaves reales (solo valores falsos en tests); `.env*` ignorado salvo `.env.example`.

**Falta:** ciclo real de pey (QR → pago $0.01 → webhook → PAID) y timbrado real: no se han corrido.

---

## 2026-12-05 · cloud · H10 Borradores de entregables (rama `claude/project-thread-qyj829`)

**Quedó**
- `docs/entregables/`: descripción (485/500 palabras), guion del video (meta 2:45), `THIRD_PARTY.md` desde `package.json`, `TESTING.md` (959/1000) y checklist contra §10 de las reglas.
- `count-words.mjs` para revisar los límites (`node docs/entregables/count-words.mjs`).
- Lo no construido lleva marca `[PENDIENTE Hx]`; datos faltantes van como `‹…›`.
- Verificación: lint ✅, test ✅ (8/8). Solo documentación; no toca `src/`.

**Falta**
- Confirmar integrantes (¿tercero?) antes del cierre de postulación: **10 dic, 23:59 CDMX**.
- Credenciales demo, link del repo y contacto en `TESTING.md`. Quitar marcas conforme avancen H3–H7.

---

## 2026-12-05 · cloud · H9 Ayuda de CoDi y revisión de accesibilidad (rama `claude/project-thread-dz2k4c`)

**Quedó**
- `/ayuda/codi`: guía para quien paga (activar CoDi una vez, pagar el QR en 4 pasos, "paga una sola vez", dónde está CoDi en BBVA/Banamex/Santander/HSBC, preguntas frecuentes). Todo sale de Banxico, Banamex, BBVA y Expansión; las fuentes están al pie de la página en APA.
- Revisión de diseño y a11y de la landing y componentes base: `docs/design/a11y-review-h9.md`. Arreglados los 4 hallazgos altos: anillo de foco visible (1.97 → 4.5:1), borde de inputs (1.72 → 3.69:1), botón del header a 44 px, enlace a la ayuda desde la landing.
- `e2e/ayuda.spec.ts` (enlace, contenido, altura ≥ 44 px) incluido en `npm run e2e`; captura `ayuda-codi` en `shots`.
- Verificación: lint ✅, typecheck ✅, test ✅ (8/8), build ✅, e2e ✅ (12/12), shots ✅.

**No confirmado**
- Cuánto tarda la activación de CoDi: ninguna fuente oficial lo dice. La página solo dice "no siempre es inmediata" (nos pasó en BBVA).

---

## 2026-12-05 · cloud · H6 CFDI Modo A (rama `claude/project-thread-ei59jb`, basada en `cloud/h3-qr`)

**Quedó**
- `src/lib/invoices/`: `InvoiceProvider` + `FacturapiProvider` (SDK oficial 6.1, solo lo confirmado en sus tipos) + servicio + store de Firestore.
- **`issueInvoiceForSale(saleId)`** (`@/lib/invoices`): para el webhook de H4 después de `markPaid`. Nunca lanza y nunca cambia el estado del pago. Idempotente: candado de 60 s en la venta, `idempotency_key` por intento, recupera por `external_id` si un intento quedó a medias, y si Facturapi responde pending (202) consulta en vez de re-crear.
- Al timbrar: `invoice.status = ISSUED` (+ `providerId`, `uuid`, `verificationUrl`) y envío por correo. Si el correo falla queda `ISSUED` con `emailError`. Si el timbrado falla: `FAILED` con mensaje en español; la venta sigue `PAID`.
- `publicSales/{id}.invoiceStatus` como espejo (sin datos fiscales) para que `/cobro` pueda mostrar "Factura enviada".
- `POST /api/sales/[id]/invoice/retry` ("Reintentar factura") y `POST /api/sales/[id]/invoice/download` `{ format: "pdf" | "xml" }` → `{ url }` (enlace temporal, no se guarda). Ambos con ID token del vendedor.
- `FACTURAPI_PRODUCT_KEY` opcional en `env.ts` y `.env.example`.
- Verificación: lint ✅, typecheck ✅, test ✅ (46; 24 nuevos), build ✅.

**No probado aún:** timbrado real (falta `FACTURAPI_KEY` test en Vercel) y el disparo desde el webhook (H4). Botones del panel (Reintentar / PDF / XML) llegan con H5.

**TODO(confirm)**: `payment_form` 03, `product_key` 01010101, IVA 16 % incluido sin retenciones, si test exige CSD y si manda correo real.

---

## 2026-12-05 · cloud · H4 Webhook de pey (rama `cloud/h4-webhook`)

**Quedó**
- `POST /api/webhooks/pey`: verifica la firma Standard Webhooks sobre el body crudo (401 si no cuadra; 503 si falta `PEY_WEBHOOK_SECRET`).
- Idempotencia con `webhookEvents/{webhook-id}` (`create()`); si el proceso falla se libera para que el reintento de pey entre (500).
- Localiza la venta por `externalMetadata.saleId`, luego `codiQrId`, luego `numRef`.
- `applyPayment` en transacción: `PAID` (guarda `paidAt`, `paidAmount`, `peyTransactionId`), `AMOUNT_MISMATCH`, o `extraPayments++` si ya estaba pagada. Actualiza `publicSales` → `/cobro/[id]` pasa a "Pagada" en vivo.
- No guarda `clabe`, `bankCode`, `accountType`, `trackingKey` ni el payload crudo.
- Modo A con datos fiscales llama al hook de factura (vacío hasta que H6 entregue `issueInvoiceForSale`); si la factura falla, el pago sigue PAID.
- Tests: 14 nuevos (firma, duplicado, doble pago, monto distinto, venta inexistente, tipos ignorados, fallo de factura, reintento). Verificación: lint ✅, typecheck ✅, test ✅ (36), build ✅, e2e ✅ (10).

**Falta (Diego):** crear el webhook en el portal de pey apuntando a `https://cuadralo-seven.vercel.app/api/webhooks/pey`, cargar `PEY_WEBHOOK_SECRET` (Secret) en Vercel y pagar un QR de $0.01. **El ciclo real no se ha corrido.**

---

## 2026-12-05 · cloud · H3 Cobro QR (rama `cloud/h3-qr`)

**Quedó**
- `POST /codi/qr` confirmado contra el OpenAPI de pey (`docs/plans/H3.md`).
- `lib/pey/client.ts`: errores tipados y mensajes en español (cuenta no activa, sin cuenta ligada, límite, mantenimiento).
- `POST /api/sales`: ID token de Firebase + lista blanca `SELLER_EMAILS` (opcional) → zod → `numRef` con transacción → pey → `sales` + `publicSales` en lote. Si pey falla no se guarda nada.
- `/login` (cuenta demo opcional con `NEXT_PUBLIC_DEMO_EMAIL/PASSWORD` en `DEMO_MODE`), guard del panel y botón Salir.
- `/panel/ventas/nueva`: concepto (≤ 40), monto, datos fiscales opcionales (RFC, régimen, CP, uso CFDI, correo).
- `/cobro/[saleId]`: público, escucha `publicSales/{id}` con `onSnapshot`, QR 300 px, monto grande, cuenta regresiva (15 min), estados Pagada/Vencida/Monto distinto listos para H4.
- `firestore.rules`: `publicSales` solo `get`, `sales` lectura autenticada, todo lo demás solo servidor.
- Verificación: lint ✅, typecheck ✅, test ✅ (22), build ✅, e2e ✅ (8), shots ✅.

**No probado aún (sin API key de pey):** el ciclo real crear venta → QR. Falta que Diego cargue `PEY_API_KEY` y publique las reglas.

---

## 2026-12-05 · cloud · H2 Dirección y sistema de diseño (rama `cloud/h2-design`)

**Quedó**
- Dirección "libreta de cuadro chico": tinta azul petróleo sobre papel verdoso, verde = pagada, ámbar = pendiente. Schibsted Grotesk como única familia. Ver `docs/design/direction.md`.
- Tokens en `src/styles/tokens.css`, mapeados a shadcn y a Tailwind.
- Componentes en `src/components/cuadralo/` (ver `docs/design/components.md`) y `ui/card.tsx`.
- Landing real (`/`) con una ilustración de libreta donde una venta pasa de Pendiente a Pagada.
- Layout del panel (`/panel`, `/panel/ventas/nueva`, `/panel/mesa`) con KPIs en cero y estados vacíos. **Sin auth todavía.**
- `npm run typecheck` ahora corre `next typegen` primero (tipos de rutas).
- Verificación: lint ✅, typecheck ✅, test ✅ (8/8), build ✅, e2e ✅ (6/6), shots ✅. Contraste AA revisado.

**Falta**
- QR real de `/cobro/[id]` (H3) usa `QrPanel`.

---

## 2026-12-05 · cloud · H1 Andamiaje

**Quedó**
- Next.js 16.5 (App Router, Cache Components), TypeScript, Tailwind 4, ESLint.
- shadcn/ui base: `components.json`, `src/lib/utils.ts` (`cn`, `formatMXN`), `components/ui/button.tsx`, tokens neutrales en `globals.css` (H2 los reemplaza).
- `src/env.ts`: validación con zod, perezosa (el build no necesita secretos). `serverEnv()`, `peyEnv()`, `facturapiEnv()`, `firebaseAdminEnv()`, `clientEnv()`, `envStatus()`.
- `.env.example` sin valores; `.env*` ignorado salvo el ejemplo.
- `src/lib/firebase/admin.ts` (server-only) y `client.ts` (solo `NEXT_PUBLIC_*`), ambos con init perezoso.
- `GET /api/health` → `{ ok, env: { pey, firebase, facturapi } }` solo booleanos.
- Vitest (4 tests de env), Playwright (`e2e` smoke y `shots` de capturas).
- Verificación: lint ✅, typecheck ✅, test ✅ (4/4), build ✅, e2e ✅ (4/4), shots ✅.

**Notas técnicas**
- Con Cache Components, Next 16 **no** acepta `export const runtime`. Se actualizó `CLAUDE.md` §5 y §9.3.
- El agente `cloud` no alcanza `ui.shadcn.com` ni `api.vercel.com` desde su shell: componentes shadcn nuevos se agregan desde la compu de Diego (o a mano); el deploy va por el MCP de Vercel o por la integración Git.
- En contenedores con Chromium preinstalado: `$env:PW_CHROMIUM_PATH` / `PW_CHROMIUM_PATH` para Playwright.

**Deploy**
- Vercel (proyecto `cuadralo`, equipo de Diego), Production desde `main`: https://cuadralo-seven.vercel.app
- Verificado sin sesión: `/` carga la landing; `/api/health` → `{"ok":true,"env":{"pey":false,"firebase":false,"facturapi":false}}` (esperado: aún no hay env vars).

**Falta / bloqueos**
- Diego: crear proyecto Firebase y cargar env vars en Vercel (Preview y Production). Nada de pey todavía: falta conectar tienda y sacar API key.
