# Entregables · Hackatón México 2026

Lo que se sube a **pey.build** (sección 10 de https://hackatonmexico.com/reglas, versión del 4 nov 2026). La entrega la hace **Diego**, como representante, solo en el portal. Código congelado el 15 dic.

## Fechas (hora de la Ciudad de México, UTC−6)

| Qué | Cuándo |
|---|---|
| **Cierre de entrega** (y de postulación), sin entregas tardías | **mar 15 dic 2026, 23:59**. Meta de envío: 22:00 |
| Evaluación (el jurado puede pedir demo en vivo) | 15 al 19 dic |
| Resultados | 19 dic 2026 |
| Demo, video y repo en línea | al menos hasta el 19 dic; se recomienda hasta el 31 ene 2027 |

Después del cierre no se despliegan cambios importantes a producción (§10). Si el jurado reporta un link roto o credenciales malas, hay 24 horas para arreglarlo.

## Qué se pega en cada campo de pey.build

| # | Elemento (§10.1) | De dónde sale |
|---|---|---|
| 1 | Nombre y descripción (≤ 500 palabras) | [`descripcion.md`](./descripcion.md), el texto entre las líneas `---` (496 palabras) |
| 2 | Demo pública + credenciales | https://cuadralo-seven.vercel.app · usuario `demo@cuadralo.mx` · la contraseña se copia de la pantalla de login (no va en el repo) |
| 3 | Video (≤ 3 min) | Link de YouTube no listado, grabado con [`guion-video.md`](./guion-video.md) |
| 4 | Repositorio (opcional) | https://github.com/DiegoRdz23/cuadralo (hacerlo público antes de enviar) |
| 5 | Componentes previos y de terceros | [`THIRD_PARTY.md`](./THIRD_PARTY.md): código previo "Ninguno" + servicios y librerías |
| 6 | Instrucciones de prueba (≤ 1000 palabras) | [`TESTING.md`](./TESTING.md), el texto entre las líneas `---` |
| 7 | Integrantes (iguales al portal) | Diego Rodriguez Alvarez (representante) y Luis Carlos Silvestre Villa Guzman |

Conteo: `node docs/entregables/count-words.mjs`.

## Antes de enviar (en orden)

1. **(Diego)** Revisar en pey.build que la postulación tenga exactamente los dos integrantes.
2. **(Diego, con Silvestre pagando)** En producción, en incógnito, con la cuenta demo:
   - Cobro de $1 con datos fiscales → pago → "Pagado" en `/cobro` y "Pagada" en el panel → "Factura enviada".
   - PDF y XML descargan. Si no: borrar "el vendedor descarga PDF y XML" de la descripción y los botones del paso 5 de `TESTING.md`.
   - El CFDI llega al correo. Si no: borrar "y se lo enviamos al cliente" y "Facturapi manda el CFDI al correo capturado".
   - "Verificar pago" en una venta pendiente responde sin error. Si no: borrar el punto 3 de la descripción (dejar "El estado llega solo por webhook…") y el caso "Verificar pago" de `TESTING.md`.
   - Cobro en mesa de $1 → pago → "Pide tu factura" → RFC → descarga. Si no: borrar la frase del modo restaurante de la descripción, la sección "Modo B" de `TESTING.md` y la escena 6 del video.
   - "Reintentar factura" no se puede forzar en producción: se queda descrito (está cubierto por tests).
3. **(Silvestre)** Abrir `/cobro`, `/factura` y `/ayuda/codi` en su celular y revisar que se vean bien.
4. **(Diego y Silvestre)** Grabar el video, subirlo como no listado y abrir el link en incógnito.
5. **(Diego)** Fusionar el PR de entregables (solo documentación) con "Create a merge commit".
6. **(Diego)** Hacer público el repo: GitHub → Settings → General → Danger Zone → Change visibility → Public. El historial ya se revisó: no hay llaves.
7. **(Diego)** Pegar todo en pey.build y enviar antes de las 22:00.
8. **(Diego y Silvestre)** No cambiar producción hasta el 19 dic.

## Requisitos técnicos que la demo cumple

- [x] Genera un Mensaje de Cobro CoDi con el API de pey (`POST /codi/qr`), en producción.
- [x] Reacciona a su resultado (webhook `codi.qr.payment_received` → "Pagada" en vivo).
- [x] Credenciales solo en backend y variables de entorno.
- [x] No guarda CLABE, banco, tipo de cuenta ni clave de rastreo.
- [x] Sin polling: webhook + Firestore en vivo; "Verificar pago" es una consulta manual.
- [x] El nombre no incluye "pey" ni "CoDi".
- [x] Solo cobran las cuentas del equipo (`SELLER_EMAILS`), según las reglas 7.3 y 7.4.
- [x] Aviso de privacidad en `/privacidad` (regla 16).
