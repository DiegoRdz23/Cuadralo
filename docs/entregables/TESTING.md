# Instrucciones de prueba

> Requisito: reglas §10.1.6, máximo **1000 palabras**. Conteo del texto entre las líneas `---`: `node docs/entregables/count-words.mjs`.
> Copia en la raíz del repo: `TESTING.md` (mismo texto). Se pega en pey.build.
>
> **Versión de entrega (15 dic 2026, código congelado).** Antes de pegar: correr las pruebas de "Antes de enviar" en `README.md`; si una falla, se borra el paso indicado ahí.

---

## Qué vas a probar

Cuádralo crea un cobro CoDi con el API de pey para cada venta y reacciona cuando el cliente paga: la venta cambia a "Pagada" en vivo y se timbra su factura. La prueba completa toma unos 5 minutos.

- **Demo:** https://cuadralo-seven.vercel.app
- **Panel del vendedor:** https://cuadralo-seven.vercel.app/login
- **Usuario de prueba:** `demo@cuadralo.mx` · **Contraseña:** la del campo de credenciales de pey.build; también aparece en la pantalla de login, con el botón **Entrar con la cuenta de prueba**.

Los cobros son **reales**, en el ambiente productivo de pey (no hay sandbox). Para pagar necesitas una app bancaria con CoDi activado. Te recomendamos cobrar **$1.00 MXN**; el dinero llega a la cuenta del equipo y no se devuelve.

## Antes de empezar: activa CoDi en tu banco

Si nunca has pagado con CoDi, actívalo en la app de tu banco (normalmente en Transferir o Pagar → CoDi). En algunos bancos la activación tarda: hazlo antes de la prueba. Hay una guía en https://cuadralo-seven.vercel.app/ayuda/codi.

Si no puedes activar CoDi, puedes seguir los pasos 1 a 3 y ver el ciclo completo en el video de la entrega.

## Modo A · Vendedor (flujo principal)

### 1. Entra al panel

1. Abre https://cuadralo-seven.vercel.app/login.
2. Entra con el usuario de prueba.
3. Verás el panel en vivo: cobrado, pendiente y vencido, y las ventas con su estado (Pendiente, Pagada, Vencida, Monto distinto) y el de su factura. Con **Día / Semana / Mes** cambias el periodo. La cuenta demo solo ve sus propias ventas.

### 2. Crea una venta con su cobro CoDi

1. Ve a **Nueva venta**.
2. Escribe un **concepto** de hasta 40 caracteres, por ejemplo `Prueba jurado`. Aparece en la app bancaria de quien paga.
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

- La pantalla del cobro cambia a **Pagado** en unos segundos.
- En el panel, la venta pasa de **Pendiente** a **Pagada** con un resaltado breve y los totales se actualizan.
- Si llenaste datos fiscales, la venta muestra **Factura enviada** y los botones **PDF**, **XML** y **Reenviar**. Facturapi manda el CFDI al correo capturado. Se timbra en modo de prueba: no se envía al SAT y no tiene validez fiscal.

Qué pasa por dentro: pey manda el webhook `codi.qr.payment_received` a `/api/webhooks/pey`. El servidor verifica la firma (Standard Webhooks), descarta duplicados con el header `webhook-id`, localiza la venta por el `saleId` que mandamos en `metadata`, compara el monto y la marca como pagada en una transacción de Firestore. El navegador escucha Firestore, por eso no hace polling al API de pey.

### 6. Casos que también puedes probar

- **Cobro vencido:** crea una venta y no la pagues; al pasar 15 minutos aparece como **Vencida**.
- **Verificar pago:** en una venta pendiente, el botón **Verificar pago** hace una sola consulta a pey (`GET /transaction/codi/qr/{id}`) por si el webhook se retrasó.
- **Pago repetido:** un QR CoDi puede pagarse más de una vez antes de expirar. Si lo pagas dos veces, la venta sigue **Pagada**, el panel muestra una alerta de pago extra y no se emite una segunda factura.
- **Fallo de factura:** si el timbrado falla, el pago no se pierde: la venta sigue **Pagada** y el panel muestra **Reintentar factura**.

## Modo B · Restaurante

1. En el panel, ve a **Cobro en mesa**, escribe concepto y monto y crea el cobro.
2. Paga el QR como en el paso 4.
3. Al pagarse, la pantalla del cobro muestra **Pide tu factura**.
4. Abre ese link (`/factura/‹token›`), captura tus datos fiscales y descarga tu CFDI (PDF y XML). El link sirve una vez y vence en 24 horas.

## Cuentas nuevas

En `/registro` cualquiera crea una cuenta. Solo las cuentas del equipo cobran con nuestra llave de pey; una cuenta nueva ve "Conecta tu cuenta de pey para empezar a cobrar" con el botón deshabilitado. El aviso de privacidad está en `/privacidad`.

## Revisar la configuración

https://cuadralo-seven.vercel.app/api/health responde qué servicios están configurados (`pey`, `firebase`, `facturapi`) solo con `true` o `false`; nunca muestra llaves.

## Correr el proyecto y los tests (opcional)

Repositorio: https://github.com/DiegoRdz23/cuadralo. Requiere Node 22.

```powershell
git clone https://github.com/DiegoRdz23/cuadralo.git
Set-Location cuadralo
npm install
Copy-Item .env.example .env.local   # llenar con llaves propias
npm test                            # pruebas unitarias (Vitest)
npm run e2e                         # smoke tests (Playwright)
npm run dev                         # http://localhost:3000
```

Los tests cubren el cliente de pey, la creación de ventas, el webhook (firma, duplicados, monto distinto, doble pago), "Verificar pago", la factura y la validación de RFC. Para recibir webhooks en local hace falta un túnel registrado en el portal de pey.

## Si algo falla

- **No aparece la opción de escanear en tu banco:** CoDi no está activado en tu app; ve a "Antes de empezar".
- **El cobro venció:** crea uno nuevo; cada QR dura 15 minutos.
- **Cualquier otro error:** escríbenos y lo resolvemos.

Contacto del equipo: Diego Rodriguez Alvarez y Luis Carlos Silvestre Villa Guzman; nuestros correos están en https://cuadralo-seven.vercel.app/privacidad.

---
