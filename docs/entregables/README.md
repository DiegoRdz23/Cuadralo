# Entregables · Hackatón México 2026

Borradores de lo que se sube a **pey.build** (sección 10 de https://hackatonmexico.com/reglas, versión del 4 nov 2026). La entrega la hace **Diego**, como representante, solo en el portal.

## Fechas (hora de la Ciudad de México, UTC−6)

| Qué | Cuándo |
|---|---|
| **Cierre de postulación** (nombre, descripción breve, categoría, integrantes). Después la lista de integrantes se congela y solo puede reducirse | **15 dic 2026, 23:59** (se movió del 10 dic) |
| **Cierre de entrega**, sin entregas tardías (se movió del sáb 12) | **mar 15 dic 2026, 23:59** |
| Resultados | ‹por confirmar: antes eran el 14 dic, ya no cuadra con la entrega del 15› |
| Demo, video y repo en línea al menos hasta resultados; se recomienda hasta | 31 ene 2027 |

## Archivos

| Archivo | Qué es | Límite | Conteo |
|---|---|---|---|
| [`descripcion.md`](./descripcion.md) | Nombre y descripción | 500 palabras | `node docs/entregables/count-words.mjs` |
| [`guion-video.md`](./guion-video.md) | Guion del video | 3:00 | meta 2:45 |
| [`THIRD_PARTY.md`](./THIRD_PARTY.md) | Componentes previos y de terceros | — | — |
| [`TESTING.md`](./TESTING.md) | Instrucciones de prueba | 1000 palabras | `node docs/entregables/count-words.mjs` |

Las marcas `[PENDIENTE: …]` señalan funciones que aún no existen o no se han probado en producción. Se quitan solo cuando la función está construida y probada en producción; lo que no se termine se borra del texto. `‹…›` = dato que falta capturar.

## Checklist contra la sección 10

Una entrega sin cualquiera de los elementos obligatorios, o con demo o video que no funcionen al cierre, **se considera no entregada** (§10).

| # | Elemento (§10.1) | Obligatorio | Estado al 10 dic | Falta |
|---|---|---|---|---|
| 1 | Nombre y descripción ≤ 500 palabras, con problema, qué hace y **cómo usa el API de pey** | Sí | Borrador actualizado (497 palabras) | Quitar las 3 marcas que quedan: "Verificar pago" contra pey real, botón "Reintentar factura" en el panel, link de factura en `/cobro` |
| 2 | Demo pública sin invitación; credenciales de prueba si hay login | Sí | https://cuadralo-seven.vercel.app en producción: login, panel en vivo, cobro CoDi real (probado el 8 dic), webhook, factura de prueba, Modo B. Cuenta demo `demo@cuadralo.mx` | Confirmar `DEMO_MODE` y credenciales demo en Vercel; publicar `firestore.rules` en Firebase; cobro real de $0.01 el día de la entrega. La contraseña no va en el repo: se pega en pey.build |
| 3 | Video ≤ 3 min, público o por enlace, con un cobro CoDi completo hasta la reacción del proyecto | Sí | Guion actualizado; todo lo que muestra ya funciona, salvo la escena 6 (link de factura en `/cobro`) | Grabar |
| 4 | Repositorio o archivos fuente | No (opcional) | Repo privado en GitHub | **Decisión pendiente.** Propuesta: público al momento de la entrega (por confirmar). Antes de abrirlo, revisar que no haya secretos en el historial |
| 5 | Declaración de componentes previos y de terceros (§9) | Sí | Actualizado contra `package.json` (agrega `jose`, Facturapi integrado, GitHub Actions) | Código previo: "Ninguno" (confirmado 13 dic: no se usó el C# de Silvestre). Revisar dependencias al cierre |
| 6 | Instrucciones de prueba ≤ 1000 palabras | Sí | Borrador actualizado (996 palabras) | Link del repo; quitar marcas. Al pegar en pey.build, cambiar la línea de contacto por la de `contacto-equipo.md` (archivo del proyecto, fuera del repo, para no publicar teléfonos) |
| 7 | Lista final de integrantes, igual a la del portal | Sí | **Confirmada (2 integrantes):** Diego Rodriguez Alvarez (representante) y Luis Carlos Silvestre Villa Guzman | Revisar que el portal tenga exactamente estos dos nombres **antes del 10 dic, 23:59** |
| — | Todo en español o inglés (§6.7) | Sí | Español | — |
| — | Materiales opcionales (pitch, sitio, métricas, testimonios) como enlaces públicos | No | — | Opcional |

### Requisitos técnicos que la demo debe cumplir (§4 de CLAUDE.md)

- [x] Genera al menos un Mensaje de Cobro CoDi con el API de pey (`POST /codi/qr`): probado en producción el 8 dic.
- [x] Reacciona a su resultado (webhook `codi.qr.payment_received` → "Pagada" en vivo): probado el 8 dic.
- [x] Funciona en producción (`https://api.pey.mx`) con las credenciales de Diego (tienda "Cuádralo", cobra a su Banamex).
- [x] Credenciales solo en backend y variables de entorno (`src/env.ts`, `.env*` ignorado).
- [x] No se guardan datos no almacenables (CLABE, banco, tipo de cuenta, clave de rastreo): el webhook los descarta.
- [x] Sin polling: el estado llega por webhook y el navegador escucha Firestore; "Verificar pago" es una consulta manual.
- [x] El nombre no incluye "pey" ni "CoDi".

## Día de la entrega (mar 15 dic)

- [ ] Ninguna marca `[PENDIENTE]` ni `‹…›` en los textos.
- [ ] Conteos dentro del límite (`node docs/entregables/count-words.mjs`).
- [ ] Demo abierta en incógnito; login demo funciona; un cobro real de punta a punta hecho ese día.
- [ ] Video abre sin sesión.
- [ ] `TESTING.md` y `THIRD_PARTY.md` copiados a la raíz del repo.
- [ ] Integrantes iguales a los del portal.
- [ ] Enviado en pey.build antes de las 23:59 (meta: 20:00).
