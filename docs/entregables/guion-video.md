# Guion del video

> Requisito: reglas §10.1.3. **Máximo 3:00**, público o por enlace (YouTube no listado o Drive con acceso por link). Debe mostrar **un cobro CoDi completo, desde el Mensaje de Cobro hasta que el proyecto reacciona al resultado**. No se exige calidad profesional. En español.
> Meta: **2:45** (15 s de margen). Narración ≈ 300 palabras: a ritmo normal queda aire para que el pago y la reacción se vean sin voz encima.
> **Versión de entrega (15 dic 2026).** Todo es real, en producción y sin simular: el pago viene del banco y el cambio de estado lo hace el webhook.

## Reparto

- **Diego** (vendedor): laptop con el panel y `/cobro/[id]`. Narra el problema, el cobro y el panel.
- **Silvestre** (cliente): celular con la app de su banco (Santander) y CoDi activado. Narra la solución, el pago y el modo restaurante.

## Preparación (10 min antes)

- Entrar a https://cuadralo-seven.vercel.app/login con la cuenta demo, en ventana de incógnito, para que se vea lo mismo que verá el jurado.
- Que el panel ya tenga 3 o 4 ventas del día (una pagada, una vencida, una pendiente), para que los totales no estén en cero.
- Probar el ciclo una vez: cobro de $1 → pago → "Pagado".
- Grabación de pantalla de la laptop en 1080p (Windows: `Win + Alt + R` con la Xbox Game Bar, o OBS). El celular se graba con su propia grabación de pantalla o con otro celular.
- En el celular: modo No molestar y ocultar saldo y número de cuenta (lo que se vea se difumina al editar).
- Concepto corto y legible: `Lente 50mm · demo`. Monto: `$1.00`.
- Se puede cortar la espera mientras abre la app del banco. Desde "Confirmar" en el banco hasta "Pagado" en la laptop va **sin corte**, en pantalla dividida.

## Escenas

| # | Tiempo | Quién habla | Qué se ve | Qué se dice |
|---|---|---|---|---|
| 1 | 0:00–0:20 | Diego | Estado de cuenta con transferencias sin referencia ("SPEI RECIBIDO 1,450.00") junto a una lista de facturas; el cursor intenta cruzarlas. | "Si vendes sin contador, esto te suena: te llegan transferencias sin referencia y a fin de mes tienes que adivinar qué factura te pagaron. Y si eres el cliente, pedir factura es guardar el ticket, entrar a un portal y capturar folios." |
| 2 | 0:20–0:35 | Silvestre | Landing de Cuádralo con el logo. Texto en pantalla: "Cada venta nace con su propio cobro CoDi". | "Por eso hicimos Cuádralo: cobras con CoDi y cada pago queda amarrado a su venta y a su factura. No concilia después adivinando; concilia desde el origen." |
| 3 | 0:35–1:05 | Diego | Panel → **Nueva venta**. Escribe concepto, monto `1` y datos fiscales (RFC `XAXX010101000`, régimen 616, uso S01, correo de Silvestre). Clic en **Cobrar**. Aparece `/cobro/[id]` con QR, monto y cuenta regresiva. Rótulo: `POST /codi/qr · API de pey`. | "Registro la venta: concepto, monto y, como el cliente quiere factura, sus datos fiscales. Al dar Cobrar, nuestro servidor le pide a pey un mensaje de cobro CoDi con una referencia única para esta venta. En segundos tengo el QR, que vence en quince minutos." |
| 4 | 1:05–1:40 | Silvestre | Celular: app del banco → CoDi → escanear el QR de la laptop → se ven monto y concepto → **Confirmar**. Pantalla dividida, celular a la izquierda y laptop a la derecha. **Sin corte** hasta que `/cobro/[id]` cambia a **Pagado**. Rótulo: `webhook codi.qr.payment_received · firma verificada`. | "Yo soy el cliente. Escaneo con la app de mi banco, veo el monto y el concepto, y confirmo." (pausa, que se vea el cambio) "Listo. pey le avisa a Cuádralo por webhook; el servidor verifica la firma, encuentra la venta exacta y la marca como pagada. Nadie recargó la página." |
| 5 | 1:40–2:05 | Diego | Panel: la fila pasa de **Pendiente** a **Pagada** con resaltado; sube "Cobrado". La venta muestra **Factura enviada** con PDF, XML y Reenviar. Clic en **PDF**. Corte rápido al correo de Silvestre con el CFDI (si llegó). | "En mi panel la venta ya está pagada y los totales se actualizaron solos. Como el cliente dejó sus datos, la factura se timbró con Facturapi y le llegó por correo. Desde aquí la descargo, la reenvío o la reintento si algo falla." |
| 6 | 2:05–2:30 | Silvestre | **Modo restaurante** (opcional; si no cabe, se corta y el cierre empieza en 2:05). Laptop: **Cobro en mesa**, $1. Celular: paga (aquí sí se puede cortar). `/cobro/[id]` muestra **Pide tu factura**; en el celular se captura el RFC y aparece la descarga. | "En un restaurante es al revés: pago en la mesa y, en la misma pantalla, me aparece 'Pide tu factura'. Pongo mi RFC en mi celular y descargo mi factura. Sin ticket y sin portal." |
| 7 | 2:30–2:45 | Diego y Silvestre | Panel con **Día / Semana / Mes** y todo cuadrado. Texto final: "Cuádralo · cuadralo-seven.vercel.app · Hecho con el API de pey y CoDi". | Diego: "Y el historial por día, semana y mes queda cuadrado solo." Silvestre: "Lo que sigue: que cada negocio conecte su propia cuenta de pey." Los dos: "Cuádralo: cobras con CoDi y tu contabilidad se cuadra sola." |

## Rótulos técnicos (opcionales, abajo a la izquierda)

- Escena 3: `POST /codi/qr → { id, qrString }` · `metadata: { saleId }` · `numRef` único
- Escena 4: `webhook codi.qr.payment_received` · firma Standard Webhooks · idempotencia por `webhook-id`
- Escena 5: `Firestore en vivo` · sin polling a pey · Facturapi (modo de prueba)

## Checklist antes de subir

- [ ] Dura 3:00 o menos (meta 2:45).
- [ ] Se ve el QR generado, el pago en el banco y el cambio a "Pagado" sin corte entre el pago y la reacción.
- [ ] No se ven saldo, CLABE, número de cuenta ni datos personales reales.
- [ ] Subido a YouTube como **No listado** (o Drive con "Cualquier persona con el enlace").
- [ ] El link abre sin iniciar sesión (probar en incógnito).
- [ ] El link sigue activo al menos hasta el 19 dic (resultados); mejor hasta el 31 ene 2027.
