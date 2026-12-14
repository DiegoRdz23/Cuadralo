# Componentes — Cuádralo

Tokens en `src/styles/tokens.css` (mapeados a Tailwind en `globals.css`: `bg-ink`, `bg-paper`, `bg-sheet`, `border-grid`, `bg-paid`, `text-paid-ink`, `bg-pending`, `text-pending-ink`, `text-alert`, `shadow-sheet`, `grid-paper`).

| Componente | Archivo | Variantes / estados | Notas |
|---|---|---|---|
| `Button` | `ui/button.tsx` | `default` (tinta), `outline` (hoja blanca), `secondary`, `ghost`, `link`, `destructive`; tamaños `sm`, `default` (44 px), `lg`, `icon`; `pending` (spinner + `aria-busy`) | shadcn. Altura ≥ 44 px salvo `sm`. Con relieve: sombra suave (`--shadow-raise`) que al presionar se vuelve hundida (`--shadow-press`) y baja 1 px |
| `inputClass` | `ui/field.ts` | normal, hover, foco, `aria-invalid`, deshabilitado | Un solo estilo para campos y selects de todos los formularios |
| `Card` | `ui/card.tsx` | — | Borde `grid`, sin sombra |
| `Money` | `cuadralo/money.tsx` | `sm`, `md`, `lg`, `xl` (monto de `/cobro`) | `Intl.NumberFormat('es-MX', MXN)`; pesos, no centavos |
| `SaleStatusPill` | `cuadralo/status-pill.tsx` | Pendiente (ámbar), Pagada (verde), Vencida (gris), Monto distinto (rojo) | Ícono + texto + color; transición de color 500 ms, sin animación con reduced motion |
| `InvoiceStatusPill` | `cuadralo/status-pill.tsx` | Sin factura, Factura pendiente, Factura enviada, Factura con error | Más discreto que el de pago |
| `QrCode` / `QrPanel` | `cuadralo/qr-panel.tsx` | `size` (default 300) | SVG generado en servidor desde `qrString`; nunca la imagen de pey |
| `EmptyState` | `cuadralo/empty-state.tsx` | con o sin `action` | Fondo cuadriculado |
| Selector de días | `panel/live-panel.tsx` | elegido, normal | Grupo segmentado: los días van en un hueco hundido (`--c-well`); el elegido sube con sombra y lleva palomita |
| `KpiCard` | `cuadralo/kpi-card.tsx` | `paid`, `pending`, `expired` | Regla izquierda del color del estado |
| `SaleRow` | `cuadralo/sale-row.tsx` | `highlight` | Container query: apilada en contenedores angostos, 4 columnas desde `@xl` |
| `Logo` / `LogoMark` | `cuadralo/logo.tsx` | `tagline` ("Que no te metan goles", en inicio y login) | Logo oficial del equipo: cuadros encimados con palomita, recortado a PNG transparente (`cuadralo-mark.png`). Wordmark en mayúsculas azul marino (`--c-brand-navy`). De ese mismo PNG salen `icon.png`, `favicon.ico` y `apple-icon.png` |
| `Switch` | `ui/switch.tsx` | encendido, apagado, foco, deshabilitado | Checkbox nativo con `role="switch"`: riel hundido y perilla con relieve; encendido en verde pagado. Facturar en nueva venta |
| `CountdownRing` | `cuadralo/countdown-ring.tsx` | normal, último 15 % en ámbar | Anillo junto a "Vence en" en `/cobro`, se vacía con los 15 min del cobro. Decorativo (`aria-hidden`) |
| `PaidMark` | `cuadralo/paid-mark.tsx` | — | Círculo verde con palomita que se dibuja sola en `/cobro` al pagar |
| `LoadingState` | `cuadralo/loading-state.tsx` | — | Logo que respira suave + texto; `role="status"` |
| `LedgerPreview` | `cuadralo/ledger-preview.tsx` | — | Solo landing: ilustración con un único cambio Pendiente → Pagada |

Foco: anillo `ring` sólido de 3 px con separación de 2 px (4.5:1 sobre papel). Borde de campos `--input` 3.69:1 sobre blanco. Ver `a11y-review-h9.md`.

Contraste verificado (WCAG AA, texto normal ≥ 4.5:1): muted/paper 4.81, pending-ink/blanco 6.92, paid-ink/blanco 5.49, tinta/verde 5.58, tinta/ámbar 7.15, blanco/rojo 5.41.

## Movimiento (`globals.css`)
Todo dentro de `@media (prefers-reduced-motion: no-preference)`; con movimiento reducido se ve el estado final sin animar.
- `cq-stamp` (420 ms): la tarjeta de "Pago recibido" en `/cobro` entra como un sello.
- `cq-draw` (360 ms, 160 ms de retraso): la palomita de `PaidMark` se dibuja. Requiere `pathLength={1}`.
- `cq-pop` (420 ms): el pill de pago crece un poco al pasar a Pagada (en `/cobro` y en la fila resaltada del panel).
- `cq-rise` (320 ms): avisos de cobro vencido o monto distinto.
- `cq-breathe`: solo en `LoadingState`.
Duración total del momento del pago ≤ 600 ms (dirección visual).
