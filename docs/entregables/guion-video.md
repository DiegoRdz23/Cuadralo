# Guion del video (borrador)

> Requisito: reglas §10.1.3. **Máximo 3:00**, público o por enlace (YouTube no listado o Drive con acceso por link). Debe mostrar **un cobro CoDi completo, desde el Mensaje de Cobro hasta que el proyecto reacciona al resultado**. No se exige calidad profesional. En español.
> Meta: **2:45** para dejar 15 s de margen. La narración suma ~216 palabras (≈ 1:30 a 150 palabras por minuto), así queda aire para que se vean el pago y la reacción sin voz encima.
>
> **Estado al 10 dic 2026** (después de los PRs 19 a 24): ya funcionan en producción el QR real, el webhook → "Pagado" en vivo, el panel en vivo y la factura de prueba al pagar (escenas 1–5 y 7). La escena 6 (Modo restaurante) depende de **[PENDIENTE: link "Pide tu factura" en `/cobro`]**; si no está al grabar, se corta. **[PENDIENTE: grabar el video.]** **No se graba nada simulado:** el pago tiene que ser real, en producción, y el cambio de estado tiene que venir del webhook.

## Preparación

- Dos dispositivos a cuadro: **laptop** con el panel y `/cobro/[id]` (grabación de pantalla, 1080p) y **celular** con la app bancaria (grabado con otro celular o con la grabación de pantalla del propio teléfono).
- Key de producción de la tienda "Cuádralo" en pey (cobra a la Banamex de Diego; ciclo real probado el 8 dic) y app bancaria del pagador con CoDi activado (Silvestre paga desde Santander). Probar el ciclo una vez antes de grabar.
- Panel con 4 o 5 ventas del día ya cargadas (pagadas, una vencida, una pendiente) para que los KPIs no estén en cero.
- Cobro de **$1.00** con concepto corto y legible (`Lente 50mm · demo`).
- Ocultar notificaciones, saldo y datos de la cuenta en la app bancaria (se difuminan en edición).
- Corte de edición permitido: la espera mientras se abre la app del banco. El momento del pago y el cambio a "Pagado" van **sin corte**, con reloj visible si se puede.

## Escenas

| # | Tiempo | Imagen | Narración (voz en off) |
|---|---|---|---|
| 1 | 0:00–0:20 | **El problema.** Estado de cuenta con transferencias sin referencia ("SPEI RECIBIDO 1,450.00") junto a una lista de facturas; un cursor intenta cruzarlas. | "Si vendes sin contador, esto te suena: te llegan transferencias sin referencia y a fin de mes tienes que adivinar qué factura te pagaron. Y si eres el cliente, pedir factura es guardar el ticket, entrar a un portal y capturar folios." |
| 2 | 0:20–0:35 | Logo y landing de Cuádralo. Texto en pantalla: "Cada venta nace con su propio cobro CoDi". | "Cuádralo cobra con CoDi y amarra cada pago con su factura. No concilia después adivinando: concilia desde el origen." |
| 3 | 0:35–1:05 | **Se genera el cobro.** Panel → Nueva venta. Se escribe concepto, monto $1 y datos fiscales del cliente. Clic en **Cobrar**. Aparece `/cobro/[id]` con el QR grande, monto y cuenta regresiva. Rótulo: "`POST /codi/qr` · API de pey". | "El vendedor registra la venta: concepto, monto y, si el cliente quiere factura, sus datos fiscales. Al cobrar, nuestro servidor pide a pey un mensaje de cobro CoDi con una referencia única para esta venta. En segundos tenemos el QR." |
| 4 | 1:05–1:45 | **Se paga.** Celular: app bancaria → CoDi → escanear el QR de la laptop → se ve monto y concepto → confirmar. Pantalla dividida: celular a la izquierda, laptop a la derecha. **Sin corte** desde "confirmar" hasta el cambio de estado. `/cobro/[id]` pasa a **"Pagado ✅"**. | "El cliente escanea con la app de su banco. Ve el monto y el concepto, confirma… y listo. pey nos avisa por webhook; verificamos la firma, encontramos la venta exacta y la marcamos como pagada. Sin recargar, sin consultar al banco." |
| 5 | 1:45–2:15 | **La reacción.** Panel: la fila pasa de **Pendiente** a **Pagada** con resaltado; KPI "Cobrado hoy" sube $1. La venta muestra **Factura enviada**; se abre el correo con el CFDI (PDF) ‹confirmar que el correo llega en modo de prueba; si no, se descarga el PDF›. | "En el panel del vendedor la venta cambia a Pagada y los totales del día se actualizan solos. Como el cliente dejó sus datos, la factura se timbra con Facturapi y le llega por correo. El pago y su factura quedan amarrados." |
| 6 | 2:15–2:35 | **Modo restaurante** (solo si ya se ve el link en `/cobro`; si no, se corta y el cierre empieza en 2:15). `/panel/mesa` → cobro de mesa → `/cobro/[id]` con "Pide tu factura" → formulario de RFC → descarga. | "En un restaurante, el cliente paga en la mesa y después abre un link para pedir su factura. Sin ticket ni portal." |
| 7 | 2:35–2:45 | Panel con todas las ventas cuadradas. Texto: "Cuádralo · cuadralo-seven.vercel.app" y "Hecho con el API de pey y CoDi". | "Cuádralo: cobras con CoDi y tu contabilidad se cuadra sola." |

## Rótulos técnicos (opcionales, abajo a la izquierda)

Dan puntos en el criterio de uso del API de pey sin alargar la narración:

- Escena 3: `POST /codi/qr → { id, qrString }` · `metadata: { saleId }` · `numRef` único
- Escena 4: `webhook codi.qr.payment_received` · firma Standard Webhooks · idempotencia por `webhook-id`
- Escena 5: `Firestore onSnapshot` · sin polling a pey

## Checklist antes de subir

- [ ] Dura 3:00 o menos (meta 2:45).
- [ ] Los primeros 20 s explican el problema.
- [ ] Se ve el QR generado, el pago en el banco y el cambio a "Pagado" sin corte entre el pago y la reacción.
- [ ] No se ven saldo, CLABE, número de cuenta ni datos personales.
- [ ] El link abre sin iniciar sesión (probar en ventana de incógnito).
- [ ] El link sigue activo hasta el 31 ene 2027.
