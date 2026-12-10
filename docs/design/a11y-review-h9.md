# Revisión de diseño y accesibilidad (H9)

## Pasada 2 — pantallas de la demo (10 dic 2026)

Alcance: `/login`, `/cobro/[saleId]`, `/panel`, `/panel/ventas/nueva`, `/panel/mesa` y `/factura/[token]` (estas dos sobre las ramas de los PRs 20–22).
Método: lectura de código; axe-core 4 (WCAG 2.0/2.1/2.2 A y AA + best practices) con Playwright en Pixel 7 y 1280 px; capturas; pruebas de foco con teclado. `/panel`, `/cobro` y los formularios se revisaron sobre una copia local con datos de ejemplo, porque sin Firestore no cargan en CI (la copia no se sube).

### Altos (arreglados)
| # | Pantalla | Hallazgo | Criterio | Arreglo | PR |
|---|---|---|---|---|---|
| 1 | `/cobro` | La cuenta regresiva estaba dentro del `aria-live`: un lector de pantalla leería "Vence en…" cada segundo | 4.1.3 / 2.2.2 | `role="status"` oculto que anuncia solo el cambio de estado; cuenta regresiva como `role="timer"` | 23 |
| 2 | Formularios (nueva venta, mesa, factura) | Al enviar con errores el foco se quedaba en el botón; con lector de pantalla no se sabía qué falló | 3.3.1 / 4.1.3 | El foco salta al primer campo con `aria-invalid`, que ya lee su error por `aria-describedby` (`src/lib/forms/focus-first-invalid.ts`) | este |
| 3 | `/cobro` pagado y `/factura` "Factura enviada" | Texto gris sobre el verde de pagado: 4.42:1 | 1.4.3 | Texto en tinta (12:1) | 23 y este |
| 4 | `/cobro` | QR de ~271 px en un Pixel 7 por los paddings | Regla QR ≥ 280 px | `QrPanel` `p-3` en móvil, `/cobro` `px-4`: 300 px desde 390 px, 278 px en 360 px | 23 |
| 5 | Header del panel | Logo y "Salir" con `ring-ring/50` (≈2:1) | 1.4.11 / 2.4.7 | `ring-ring` sólido con offset | 23 |

### Medios (arreglados)
- `/cobro` sin `h1`: el concepto pasa a `h1` con el mismo estilo (PR 23).
- `EmptyState` usaba `h3` bajo el `h1` del panel: ahora `h2` (PR 23).
- "← Volver al panel" en `/cobro` medía ~20 px de alto: `min-h-11` (PR 23).
- Nueva venta: las pistas (contador del concepto, formato de RFC) no estaban ligadas al campo: ahora van en `aria-describedby`.
- Campos obligatorios sin marcar: `aria-required` en nueva venta, total de mesa y `/factura`; `/factura` dice "Todos los campos son obligatorios".
- `/factura`: el CP del cliente usa `autocomplete="postal-code"` (1.3.5).
- `/login`: el error queda ligado a correo y contraseña (`aria-invalid` + `aria-describedby`).

### Bajos (pendientes, no bloquean)
- `/factura` en móvil: el `select` de régimen corta el texto ("612 · Personas Físicas con Actividades Emp…"). Al abrirlo se ve completo.
- Placeholder "4" en "Mesa o cuenta" (1.9:1). Es opcional y la pista de abajo dice qué verá el cliente.
- Sin enlace "Saltar al contenido" en el panel; los landmarks (`nav`, `main`) cubren 2.4.1.
- Pendiente de Diego: montar `<InvoiceRequestLink>` en `/cobro` (Modo B). Su QR ya es `aria-hidden` y el enlace "Pide tu factura" mide 48 px.

### Lo que ya estaba bien
Estados de venta y factura con texto + ícono + color; anuncio en vivo de cambios en el panel (`aria-live` solo con el texto del cambio); `prefers-reduced-motion` en la transición de pagado; `lang="es-MX"`; campos de 44 px; contraste de bordes de campo 3.7:1; monto de `/cobro` en 49–61 px.

Antes: 1 serio y 3 moderados en axe. Después: 0 en las 9 vistas revisadas.

---

## Pasada 1 — landing y componentes base (5 dic)

Fecha: 2026-12-05 · Alcance: `/`, `/ayuda/codi` y `src/components/{ui,cuadralo}`. El panel, `/cobro` y los formularios son de H3–H5 y no se tocaron (salvo el anillo de foco de `panel-nav.tsx`).
Método: lectura de código, contraste calculado con la fórmula WCAG 2.1, capturas de Playwright (Pixel 7 y 1280 px) y pruebas e2e.

## Hallazgos altos (arreglados)
| # | Hallazgo | Criterio | Arreglo |
|---|---|---|---|
| 1 | El anillo de foco usaba `ring/50`: 1.97:1 sobre papel. No se veía con teclado | WCAG 1.4.11 / 2.4.7 (≥ 3:1) | `Button` y `PanelNav`: `ring-ring` sólido (4.5:1) con `ring-offset-2`. `globals.css`: outline de 3 px en enlaces y controles sin anillo propio |
| 2 | Borde de campos (`--input` `#B9C9C0`): 1.72:1 sobre blanco. Los inputs de H3 no se distinguían | WCAG 1.4.11 | `--input` → `#748A81` (3.69:1 sobre blanco, 3.38:1 sobre papel) |
| 3 | "Entrar al panel" usaba `size="sm"` (36 px) | Regla del proyecto ≥ 44 px (CLAUDE.md §3.3) | Tamaño `default` (44 px). Test e2e lo mide |
| 4 | Nada llevaba al pagador a la guía de CoDi | Fricción real §1 | Botón "Cómo pagar con CoDi" en el hero y enlace en el pie de la landing |

## Hallazgos medios / bajos (pendientes, no bloquean)
- `LedgerPreview` tiene `aria-live` en toda la lista: un lector de pantalla puede leer la fila completa al cambiar. Aceptable para una ilustración; mejor anunciar solo "Tripié de aluminio: Pagada".
- Botón `outline`: su borde (`--c-grid`) mide 1.38:1. El texto identifica el botón, así que no falla WCAG, pero en pantallas con brillo alto se pierde.
- `Button size="sm"` (36 px) sigue existiendo: úsalo solo en tablas densas de escritorio, nunca como acción principal en móvil.
- `text-muted-foreground` sobre `bg-muted` mide 4.36:1 (no llega a 4.5). Hoy ningún componente lo combina; evitarlo.

## Lo que ya estaba bien
`lang="es-MX"`, estados con texto + ícono + color, `prefers-reduced-motion` respetado, contrastes de texto ≥ 4.5:1 (ver `components.md`), jerarquía de encabezados correcta.
