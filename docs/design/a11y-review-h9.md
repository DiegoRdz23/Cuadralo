# Revisión de diseño y accesibilidad (H9) — landing y componentes base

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
