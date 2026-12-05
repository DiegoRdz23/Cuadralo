# Nombre y descripción (borrador)

> Requisito: reglas §10.1.1, máximo **500 palabras**, en español o inglés, explicando **de forma explícita cómo se usa el API de pey**.
> Conteo del texto entre las líneas `---` (sin títulos ni esta nota): ver el pie del archivo. Se cuenta con `node docs/entregables/count-words.mjs`.
>
> **Estado al 5 dic 2026.** El texto describe el producto que se va a entregar. Cada función que aún no existe lleva una marca `[PENDIENTE Hx]` que **se borra solo cuando esté construida y probada**. Antes de pegar en pey.build no debe quedar ninguna marca; si algo no se terminó, se quita del texto.
>
> | Función | Estado |
> |---|---|
> | Landing, panel (diseño), dirección visual | Hecho (en `main`) |
> | Login, nueva venta, `POST /codi/qr`, `/cobro/[id]` con QR | Código en PR #2 (`cloud/h3-qr`), **sin probar contra pey** (falta API key) |
> | Webhook de pey (`codi.qr.payment_received`) y paso a "Pagada" en vivo | No construido (H4) |
> | Panel de conciliación con KPIs y alertas | No construido (H5) |
> | CFDI con Facturapi (Modo A) | No construido (H6) |
> | Modo restaurante (`/panel/mesa`, `/factura/[token]`) | No construido (H7) |

---

**Cuádralo**

Cobra con CoDi y amarra cada pago con su factura.

**El problema.** En México, quien vende sin contador (una tienda, un freelancer) cobra por transferencia y factura por separado. Las transferencias llegan sin una referencia clara y, al final del mes, alguien tiene que cruzar a mano el estado de cuenta contra las facturas para saber qué ya le pagaron. Del lado del comprador, pedir factura en un restaurante significa guardar el ticket, entrar a un portal y capturar folios.

**La solución.** En Cuádralo cada venta nace con su propio cobro CoDi. El vendedor captura el concepto, el monto y, si el cliente quiere factura, sus datos fiscales. El cliente escanea el QR desde la app de su banco y paga. En ese momento la venta cambia a "Pagada" en la pantalla del vendedor, sin recargar, y la factura se timbra sola [PENDIENTE H4/H6]. Las apps de conciliación concilian después, adivinando con montos y fechas; Cuádralo concilia desde el origen, porque cada pago trae la referencia de su venta.

**Cómo usamos el API de pey.**

1. **Generar el Mensaje de Cobro.** Al registrar una venta, nuestro backend llama a `POST /codi/qr` con `amount`, `concept` (máx. 40 caracteres, lo ve el pagador), `expiration` de 15 minutos, un `numRef` numérico único que reservamos con una transacción en Firestore, y `metadata: { saleId }`. Con el `qrString` de la respuesta dibujamos el QR en `/cobro/[id]`; no pedimos la imagen a pey para no alentar la respuesta.
2. **Reaccionar al resultado.** Registramos un webhook en el portal de pey. Cuando llega `codi.qr.payment_received`, verificamos la firma Standard Webhooks sobre el body crudo y usamos el header `webhook-id` como clave de idempotencia. Localizamos la venta por `metadata.externalMetadata.saleId` (y, como respaldo, por `numRef` y `codiQrId`), comparamos el monto pagado con el esperado y marcamos la venta como pagada en una transacción [PENDIENTE H4]. Si el monto no coincide, la venta queda en "Monto distinto" y no se factura. Si el mismo QR se paga dos veces, se registra el pago extra sin facturar doble.
3. **Verificación manual, sin polling.** Respetamos los rate limits: el estado llega solo por webhook y el navegador escucha Firestore en vivo. Solo un botón "Verificar pago" consulta `GET /transaction/codi/qr/{id}` cuando el vendedor lo pide [PENDIENTE H5].
4. **Seguridad y datos.** La API key y el secreto del webhook viven solo en variables de entorno del servidor. De la notificación guardamos únicamente `transactionId`, monto, fecha, `codiQrId`, `numRef` y tipo; descartamos CLABE, banco, tipo de cuenta y clave de rastreo.

**Después del pago.** Con el pago confirmado, timbramos el CFDI con Facturapi y se lo enviamos al cliente; si el timbrado falla, el pago sigue registrado y el vendedor puede reintentar [PENDIENTE H6]. En el modo restaurante, el cliente paga en la mesa y después abre un link para capturar su RFC y descargar su factura, sin ticket ni portal [PENDIENTE H7].

**Stack.** Next.js en Vercel, Firebase y Facturapi.

---

Conteo al 5 dic: **485 / 500** palabras (incluye las marcas `[PENDIENTE]`).
