# Nombre y descripción

> Requisito: reglas §10.1.1, máximo **500 palabras**, en español o inglés, explicando **de forma explícita cómo se usa el API de pey**.
> Conteo del texto entre las líneas `---` (sin títulos ni esta nota): `node docs/entregables/count-words.mjs`.
>
> **Versión de entrega (15 dic 2026, código congelado).** Describe lo que está en `main`. Antes de pegar en pey.build, Diego corre las pruebas de "Antes de enviar" en `README.md`; si una falla, se borra la frase que la describe (está indicada en esa lista).

---

**Cuádralo**

Cobra con CoDi y amarra cada pago con su factura.

**El problema.** En México, quien vende sin contador cobra por transferencia y factura por separado. Las transferencias llegan sin una referencia clara y, al final del mes, alguien tiene que cruzar a mano el estado de cuenta contra las facturas para saber qué ya le pagaron. Del lado del comprador, pedir factura en un restaurante significa guardar el ticket, entrar a un portal y capturar folios.

**La solución.** En Cuádralo cada venta nace con su propio cobro CoDi. El vendedor captura el concepto, el monto y, si el cliente quiere factura, sus datos fiscales. El cliente escanea el QR desde la app de su banco y paga. En ese momento la venta cambia a "Pagada" en vivo y la factura se timbra sola. Las apps de conciliación concilian después, adivinando con montos y fechas; Cuádralo concilia desde el origen, porque cada pago trae la referencia de su venta. El panel muestra en vivo lo cobrado, pendiente y vencido, con historial por día, semana y mes.

**Cómo usamos el API de pey.**

1. **Generar el Mensaje de Cobro.** Al registrar una venta, nuestro backend llama a `POST /codi/qr` con `amount`, `concept` (máx. 40 caracteres), `expiration` de 15 minutos, un `numRef` único que reservamos con una transacción en Firestore y `metadata: { saleId }`. Con el `qrString` dibujamos el QR en `/cobro/[id]`.
2. **Reaccionar al resultado.** Cuando llega el webhook `codi.qr.payment_received`, verificamos la firma Standard Webhooks y usamos `webhook-id` como clave de idempotencia. Localizamos la venta por `saleId` (con respaldo por `numRef` y `codiQrId`), comparamos el monto y la marcamos pagada en una transacción. Si el monto no coincide, queda en "Monto distinto" y no se factura; si el QR se paga dos veces, registramos el pago extra sin facturar doble.
3. **Sin polling.** El estado llega solo por webhook y el navegador escucha Firestore. Un botón "Verificar pago" consulta `GET /transaction/codi/qr/{id}` una sola vez, cuando el vendedor lo pide.
4. **Seguridad y datos.** La API key y el secreto del webhook viven solo en el servidor. De la notificación guardamos `transactionId`, monto, fecha, `codiQrId`, `numRef` y tipo; descartamos CLABE, banco, tipo de cuenta y clave de rastreo.

**Después del pago.** Timbramos el CFDI con Facturapi (modo de prueba, sin validez fiscal) y se lo enviamos al cliente. Desde el panel, el vendedor descarga PDF y XML, reenvía la factura o la reintenta si el timbrado falló; el pago nunca se pierde. En el modo restaurante, el cliente paga en la mesa y la pantalla del cobro le muestra "Pide tu factura": captura su RFC en su celular y descarga su CFDI, sin ticket ni portal.

**Cuentas y privacidad.** Cualquiera puede crear una cuenta, pero hoy solo cobran las cuentas del equipo; las demás ven "Conecta tu cuenta de pey, próximamente". Lo siguiente: que cada negocio conecte su propia cuenta de pey y Facturapi. El aviso de privacidad está en `/privacidad`.

**Stack.** Next.js en Vercel, Firebase y Facturapi.

---
