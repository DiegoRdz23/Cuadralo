# Nombre y descripción (borrador)

> Requisito: reglas §10.1.1, máximo **500 palabras**, en español o inglés, explicando **de forma explícita cómo se usa el API de pey**.
> Conteo del texto entre las líneas `---` (sin títulos ni esta nota): ver el pie del archivo. Se cuenta con `node docs/entregables/count-words.mjs`.
>
> **Estado al 10 dic 2026** (después de fusionar los PRs 19 a 24). El texto describe el producto que se va a entregar. Lo que aún no funciona o no se ha probado lleva una marca `[PENDIENTE: …]` que **se borra solo cuando esté construido y probado**. Antes de pegar en pey.build no debe quedar ninguna marca; si algo no se terminó, se quita del texto.
>
> | Función | Estado |
> |---|---|
> | Landing, dirección visual, `/ayuda/codi` | Hecho (en producción) |
> | Login, nueva venta, `POST /codi/qr`, `/cobro/[id]` con QR | Hecho. Ciclo real probado el 8 dic (venta de $0.02 pagada desde Santander, abono en Banamex) |
> | Webhook de pey (`codi.qr.payment_received`) y paso a "Pagada" en vivo | Hecho y probado en producción el 8 dic |
> | Panel de conciliación con KPIs, lista en vivo y alertas | Hecho (PRs 12–14) |
> | Botón "Verificar pago" | Construido (PR 15), **sin probar contra pey real** |
> | CFDI con Facturapi (Modo A), validación de RFC/régimen/uso | Hecho (facturas de prueba saliendo al pagar; validación en PR 19). Falta el botón "Reintentar factura" en el panel |
> | Modo restaurante (`/panel/mesa`, `/factura/[token]`) | Construido (PRs 20–21). **Falta mostrar el link "Pide tu factura" en `/cobro`** y probar el ciclo real |

---

**Cuádralo**

Cobra con CoDi y amarra cada pago con su factura.

**El problema.** En México, quien vende sin contador (una tienda, un freelancer) cobra por transferencia y factura por separado. Las transferencias llegan sin una referencia clara y, al final del mes, alguien tiene que cruzar a mano el estado de cuenta contra las facturas para saber qué ya le pagaron. Del lado del comprador, pedir factura en un restaurante significa guardar el ticket, entrar a un portal y capturar folios.

**La solución.** En Cuádralo cada venta nace con su propio cobro CoDi. El vendedor captura el concepto, el monto y, si el cliente quiere factura, sus datos fiscales. El cliente escanea el QR desde la app de su banco y paga. En ese momento la venta cambia a "Pagada" en la pantalla del vendedor, sin recargar, y la factura se timbra sola. Las apps de conciliación concilian después, adivinando con montos y fechas; Cuádralo concilia desde el origen, porque cada pago trae la referencia de su venta.

**Cómo usamos el API de pey.**

1. **Generar el Mensaje de Cobro.** Al registrar una venta, nuestro backend llama a `POST /codi/qr` con `amount`, `concept` (máx. 40 caracteres, lo ve el pagador), `expiration` de 15 minutos, un `numRef` numérico único que reservamos con una transacción en Firestore, y `metadata: { saleId }`. Con el `qrString` de la respuesta dibujamos el QR en `/cobro/[id]`; no pedimos la imagen a pey para no alentar la respuesta.
2. **Reaccionar al resultado.** Registramos un webhook en el portal de pey. Cuando llega `codi.qr.payment_received`, verificamos la firma Standard Webhooks sobre el body crudo y usamos el header `webhook-id` como clave de idempotencia. Localizamos la venta por `metadata.externalMetadata.saleId` (y, como respaldo, por `numRef` y `codiQrId`), comparamos el monto pagado con el esperado y marcamos la venta como pagada en una transacción. Si el monto no coincide, la venta queda en "Monto distinto" y no se factura. Si el mismo QR se paga dos veces, se registra el pago extra sin facturar doble.
3. **Verificación manual, sin polling.** Respetamos los rate limits: el estado llega solo por webhook y el navegador escucha Firestore en vivo. Solo un botón "Verificar pago" consulta `GET /transaction/codi/qr/{id}` cuando el vendedor lo pide [PENDIENTE: probar contra pey real].
4. **Seguridad y datos.** La API key y el secreto del webhook viven solo en variables de entorno del servidor. De la notificación guardamos únicamente `transactionId`, monto, fecha, `codiQrId`, `numRef` y tipo; descartamos CLABE, banco, tipo de cuenta y clave de rastreo.

**Después del pago.** Con el pago confirmado, timbramos el CFDI con Facturapi (modo de prueba, sin validez fiscal) y se lo enviamos al cliente; si el timbrado falla, el pago sigue registrado y el vendedor puede reintentar [PENDIENTE: botón en el panel]. En el modo restaurante, el cliente paga en la mesa y después abre un link para capturar su RFC y descargar su factura, sin ticket ni portal [PENDIENTE: link de factura en `/cobro`].

**Stack.** Next.js en Vercel, Firebase y Facturapi.

---

Conteo al 10 dic: **497 / 500** palabras (incluye las marcas `[PENDIENTE]`; al quitarlas baja).
