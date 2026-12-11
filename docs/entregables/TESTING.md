# Instrucciones de prueba (borrador)

> Requisito: reglas §10.1.6, máximo **1000 palabras**. Conteo del texto entre las líneas `---`: `node docs/entregables/count-words.mjs`.
> Al cierre este archivo se copia a `TESTING.md` en la raíz del repo y se pega en pey.build.
>
> **Estado al 10 dic 2026** (después de fusionar los PRs 19 a 24). Los pasos marcados `[PENDIENTE: …]` aún no funcionan o no se han probado en producción. Se borra la marca cuando el paso se haya probado en producción; si al cierre algo no existe, se quita el paso completo. `‹…›` = dato que falta capturar.

---

## Qué vas a probar

Cuádralo crea un cobro CoDi con el API de pey para cada venta y reacciona cuando el cliente paga: la venta cambia a "Pagada" en vivo y se timbra su factura. La prueba completa toma unos 5 minutos.

- **Demo:** https://cuadralo-seven.vercel.app
- **Panel del vendedor:** https://cuadralo-seven.vercel.app/login
- **Usuario de prueba:** `demo@cuadralo.mx` · **Contraseña:** la del campo de credenciales de pey.build; también aparece en la pantalla de login [PENDIENTE: activar `DEMO_MODE` en Vercel]

Los cobros son **reales**, en el ambiente productivo de pey (no hay sandbox). Para pagar necesitas una app bancaria con CoDi activado. Te recomendamos cobrar **$1.00 MXN**; el dinero llega a la cuenta del equipo y no se devuelve.

## Antes de empezar: activa CoDi en tu banco

Si nunca has pagado con CoDi, actívalo en la app de tu banco (normalmente en Transferir o Pagar → CoDi). En algunos bancos la activación tarda: hazlo antes de la prueba. Hay una guía en https://cuadralo-seven.vercel.app/ayuda/codi.

Si no puedes activar CoDi, puedes seguir los pasos 1 a 3 y ver el ciclo completo en el video de la entrega.

## Modo A · Vendedor (flujo principal)

### 1. Entra al panel

1. Abre https://cuadralo-seven.vercel.app/login.
2. Entra con el usuario de prueba de arriba.
3. Verás el panel en vivo: totales del día y ventas con su estado (Pendiente, Pagada, Vencida, Monto distinto) y el de su factura.

### 2. Crea una venta con su cobro CoDi

1. Ve a **Nueva venta** (`/panel/ventas/nueva`).
2. Escribe un **concepto** de hasta 40 caracteres, por ejemplo `Prueba jurado`. El concepto aparece en la app bancaria de quien paga.
3. Escribe el **monto**: `1`.
4. (Opcional) Llena los **datos fiscales** para que se emita factura: RFC, razón social, régimen fiscal, código postal, uso de CFDI y correo. Para probar sin datos reales usa el RFC genérico `XAXX010101000`, régimen `616 · Sin obligaciones fiscales` y uso `S01 · Sin efectos fiscales`; usa tu correo si quieres recibir la factura. El formulario valida RFC, régimen y uso de CFDI.
5. Da clic en **Cobrar**.

En ese momento el servidor llama a `POST /codi/qr` de pey con el monto, el concepto, una expiración de 15 minutos, una referencia numérica única (`numRef`) y el identificador de la venta en `metadata`.

### 3. Muestra el QR al cliente

Se abre la pantalla pública del cobro (`/cobro/‹id›`): QR grande, monto, concepto y una cuenta regresiva de 15 minutos. El vendedor la enseña al cliente o le manda el link; no muestra datos fiscales.

### 4. Paga desde tu banco

1. Abre la app de tu banco → CoDi → **Escanear QR**.
2. Escanea el QR de la pantalla.
3. Revisa que el monto y el concepto coincidan y confirma el pago.

### 5. Mira la reacción del sistema

Sin recargar la página:

- La pantalla del cobro cambia a **"Pagado ✅"** en unos segundos.
- En el panel, la venta pasa de **Pendiente** a **Pagada** con un resaltado breve y los totales del día se actualizan.
- Si llenaste datos fiscales, la venta muestra **Factura enviada** y Facturapi manda el CFDI al correo capturado ‹confirmar que el correo llega en modo de prueba›. La factura se timbra con Facturapi en modo de prueba: no se envía al SAT y no tiene validez fiscal.

Qué pasa por dentro: pey manda el webhook `codi.qr.payment_received` a `/api/webhooks/pey`. El servidor verifica la firma (Standard Webhooks), descarta duplicados con el header `webhook-id`, localiza la venta por el `saleId` que mandamos en `metadata`, compara el monto y la marca como pagada en una transacción de Firestore. El navegador escucha Firestore, por eso no hace polling al API de pey.

### 6. Casos que también puedes probar

- **Cobro vencido:** crea una venta y no la pagues; al pasar 15 minutos aparece como **Vencida** en el panel.
- **Verificar pago:** en una venta pendiente, el botón **Verificar pago** hace una sola consulta a pey (`GET /transaction/codi/qr/{id}`) por si el webhook se retrasó [PENDIENTE: probar contra pey real].
- **Pago repetido:** un QR CoDi puede pagarse más de una vez antes de expirar. Si lo pagas dos veces, la venta sigue **Pagada**, el panel muestra una alerta de pago extra y no se emite una segunda factura [PENDIENTE: probar en producción].
- **Fallo de factura:** si el timbrado falla, el pago no se pierde: la venta sigue **Pagada**, el panel muestra una alerta de factura fallida y un botón **Reintentar factura** [PENDIENTE: botón en el panel].

## Modo B · Restaurante

1. En el panel, ve a **Cobro en mesa** (`/panel/mesa`), escribe concepto y monto y crea el cobro.
2. Paga el QR como en el paso 4.
3. Al pagarse, la pantalla del cobro muestra **Pide tu factura** [PENDIENTE: link de factura en `/cobro`].
4. Abre ese link (`/factura/‹token›`), captura tus datos fiscales y descarga tu CFDI. El link es de un solo uso y vence en 24 horas.

## Revisar la configuración

https://cuadralo-seven.vercel.app/api/health responde qué servicios están configurados (`pey`, `firebase`, `facturapi`) solo con `true` o `false`; nunca muestra llaves.

## Correr el proyecto y los tests (opcional)

Repositorio: ‹link; público al momento de la entrega (por confirmar)›. Requiere Node 22.

```powershell
git clone ‹url del repo›
Set-Location cuadralo
npm install
Copy-Item .env.example .env.local   # llenar con llaves propias
npm test                            # pruebas unitarias (Vitest)
npm run e2e                         # smoke tests (Playwright)
npm run dev                         # http://localhost:3000
```

Los tests cubren el cliente de pey, la creación de ventas, el webhook (firma, duplicados, monto distinto, doble pago), "Verificar pago", la factura y la validación de RFC. Para recibir webhooks en local hace falta un túnel (`npx cloudflared tunnel --url http://localhost:3000`) registrado en el portal de pey.

## Si algo falla

- **"La cuenta de cobro aún no está activa":** pey todavía no activa la cuenta CoDi ligada a la API key. Avísanos y cambiamos a la cuenta que esté activa.
- **No aparece la opción de escanear en tu banco:** CoDi no está activado en tu app; ve a la sección "Antes de empezar".
- **El cobro venció:** crea uno nuevo; cada QR dura 15 minutos.

Contacto del equipo: Diego Rodriguez Alvarez y Luis Carlos Silvestre Villa Guzman (correos y celulares en la versión entregada en pey.build).

---
