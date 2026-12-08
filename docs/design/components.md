# Componentes — Cuádralo

Tokens en `src/styles/tokens.css` (mapeados a Tailwind en `globals.css`: `bg-ink`, `bg-paper`, `bg-sheet`, `border-grid`, `bg-paid`, `text-paid-ink`, `bg-pending`, `text-pending-ink`, `text-alert`, `shadow-sheet`, `grid-paper`).

| Componente | Archivo | Variantes / estados | Notas |
|---|---|---|---|
| `Button` | `ui/button.tsx` | `default` (tinta), `outline`, `secondary`, `ghost`, `link`, `destructive`; tamaños `sm`, `default` (44 px), `lg`, `icon` | shadcn. Altura ≥ 44 px salvo `sm` |
| `Card` | `ui/card.tsx` | — | Borde `grid`, sin sombra |
| `Money` | `cuadralo/money.tsx` | `sm`, `md`, `lg`, `xl` (monto de `/cobro`) | `Intl.NumberFormat('es-MX', MXN)`; pesos, no centavos |
| `SaleStatusPill` | `cuadralo/status-pill.tsx` | Pendiente (ámbar), Pagada (verde), Vencida (gris), Monto distinto (rojo) | Ícono + texto + color; transición de color 500 ms, sin animación con reduced motion |
| `InvoiceStatusPill` | `cuadralo/status-pill.tsx` | Sin factura, Factura pendiente, Factura enviada, Factura con error | Más discreto que el de pago |
| `QrCode` / `QrPanel` | `cuadralo/qr-panel.tsx` | `size` (default 300) | SVG generado en servidor desde `qrString`; nunca la imagen de pey |
| `EmptyState` | `cuadralo/empty-state.tsx` | con o sin `action` | Fondo cuadriculado |
| `KpiCard` | `cuadralo/kpi-card.tsx` | `paid`, `pending`, `expired` | Regla izquierda del color del estado |
| `SaleRow` | `cuadralo/sale-row.tsx` | `highlight` | Container query: apilada en contenedores angostos, 4 columnas desde `@xl` |
| `Logo` | `cuadralo/logo.tsx` | — | Cuadro con palomita verde |
| `LedgerPreview` | `cuadralo/ledger-preview.tsx` | — | Solo landing: ilustración con un único cambio Pendiente → Pagada |

Foco: anillo `ring` sólido de 3 px con separación de 2 px (4.5:1 sobre papel). Borde de campos `--input` 3.69:1 sobre blanco. Ver `a11y-review-h9.md`.

Contraste verificado (WCAG AA, texto normal ≥ 4.5:1): muted/paper 4.81, pending-ink/blanco 6.92, paid-ink/blanco 5.49, tinta/verde 5.58, tinta/ámbar 7.15, blanco/rojo 5.41.
