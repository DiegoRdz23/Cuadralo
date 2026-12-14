# Dirección visual — Cuádralo

## De qué se trata
Cuádralo lo usa quien vende sin contador: una tienda de cámaras, una fonda, un freelancer. Su libreta de cuentas hoy es un cuaderno de **cuadro chico** o un Excel; "cuadrar" es literalmente hacer que las cuentas coincidan. La interfaz toma ese objeto: hoja cuadriculada, tinta, y el momento en que una venta queda **cuadrada** (pagada y facturada).

Pantallas clave para el video: `/cobro/[id]` (el QR y el instante del pago) y `/panel` (la lista que cambia sola).

## Principios
1. **El pago es el momento.** Toda la energía visual se gasta en el cambio Pendiente → Pagada. Lo demás es quieto.
2. **La cuadrícula es el fondo, no la decoración.** Aparece solo donde hay "libreta" (hero, panel de ventas, QR). Nunca en botones ni texto corrido.
3. **Los números mandan.** Montos grandes y alineados a la derecha en listas. El monto se lee antes que el concepto.
4. **Estado = texto + ícono + color.** Nunca solo color (accesibilidad y video comprimido).
5. **Español llano.** Glosario de CLAUDE.md §9.4, frases cortas, sin mayúsculas sostenidas.

## Paleta
| Token | Hex | Uso |
|---|---|---|
| `--c-ink` | `#12343B` | Texto, botón primario, bordes fuertes. Azul petróleo de tinta, no negro |
| `--c-paper` | `#F3F6F2` | Fondo general: blanco ligeramente verdoso de libreta |
| `--c-sheet` | `#FFFFFF` | Superficies (paneles, QR) |
| `--c-grid` | `#D3DED8` | Líneas de la cuadrícula y bordes suaves |
| `--c-paid` | `#2FBF71` | Fondo de "Pagada" / acento de éxito (con texto tinta) |
| `--c-paid-ink` | `#17784A` | Texto verde sobre blanco (≥ 4.5:1) |
| `--c-pending` | `#F2B33D` | Fondo de "Pendiente" (marcatextos) con texto tinta |
| `--c-pending-ink` | `#7A5200` | Texto ámbar sobre blanco |
| `--c-alert` | `#C2372F` | Monto distinto, error de factura |
| `--c-muted` | `#5B7072` | Texto secundario (≥ 4.5:1 sobre paper) |

## Tipografía
- **Inter** para texto y **Plus Jakarta Sans** para titulares y montos grandes (sistema de diseño v1.0 del equipo, 14 dic 2026). Antes era Schibsted Grotesk.
- Escala (1.25): 14 / 16 / 20 / 25 / 31 / 39 / 49 / 61 px. Cuerpo 16–18 px, interlineado 1.5. Titulares 700–800, tracking −0.02em.
- Monto en `/cobro`: 61 px+ (móvil 49 px), 800.

## Estilo suave (14 dic 2026)
- Paleta del sistema v1.0: Deep Navy `#0E243A` (tinta), Electric Teal `#00B4D8` (solo decoración), Fresh Green `#10B981` (pagado), Slate oscurecido `#56657A` (texto secundario), Off-White `#F8FAFC` (superficies) sobre fondo `#EEF2F7`.
- Neumorfismo: tarjetas y botones salen del fondo con sombra doble (oscura abajo a la derecha, blanca arriba a la izquierda); los pozos y campos se hunden. El botón principal usa el degradado del logo en tonos oscuros (`#0E7490` a `#047857`) para que el texto blanco pase 4.5:1.
- Las filas de ventas no cambiaron de forma (pedido de Diego); solo heredan los colores nuevos.

## Forma
- Radios: 6 px controles, 10 px paneles, 999 px solo en pills de estado. Jerarquía, no un radio para todo.
- Sombras: casi nulas. Los paneles se separan con borde `--c-grid` de 1 px; solo el QR lleva una sombra de "hoja encima" (`0 1px 0 #D3DED8, 0 12px 24px -16px rgb(18 52 59 / .35)`).
- Cuadrícula: 16 px, líneas de 1 px `--c-grid` al 60 %.
- Movimiento: una transición de pago (≤ 600 ms: el pill cambia de ámbar a verde y la fila se resalta). `prefers-reduced-motion` → cambio instantáneo.

## Referencias de intención
- Cuaderno Scribe de cuadro chico y la tinta azul de pluma.
- Tickets de caja y sellos de "PAGADO" de las papelerías (solo como idea del momento de confirmación).
- Estados de cuenta bancarios mexicanos: columnas de montos limpias.

## Lo que evitamos
Gradientes morados, cards idénticas con sombra gris, fondo crema con serif, negro con acento neón, etiquetas en mayúsculas espaciadas, flechas "→" en botones.
