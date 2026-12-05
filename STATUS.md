# STATUS — Cuádralo

Una entrada por sesión, la más reciente arriba.

---

## 2026-12-05 · cloud · H9 Ayuda de CoDi y revisión de accesibilidad (rama `claude/project-thread-dz2k4c`)

**Quedó**
- `/ayuda/codi`: guía para quien paga (activar CoDi una vez, pagar el QR en 4 pasos, "paga una sola vez", dónde está CoDi en BBVA/Banamex/Santander/HSBC, preguntas frecuentes). Todo sale de Banxico, Banamex, BBVA y Expansión; las fuentes están al pie de la página en APA.
- Revisión de diseño y a11y de la landing y componentes base: `docs/design/a11y-review-h9.md`. Arreglados los 4 hallazgos altos: anillo de foco visible (1.97 → 4.5:1), borde de inputs (1.72 → 3.69:1), botón del header a 44 px, enlace a la ayuda desde la landing.
- `e2e/ayuda.spec.ts` (enlace, contenido, altura ≥ 44 px) incluido en `npm run e2e`; captura `ayuda-codi` en `shots`.
- Verificación: lint ✅, typecheck ✅, test ✅ (8/8), build ✅, e2e ✅ (12/12), shots ✅.

**No confirmado**
- Cuánto tarda la activación de CoDi: ninguna fuente oficial lo dice. La página solo dice "no siempre es inmediata" (nos pasó en BBVA).

---

## 2026-12-05 · cloud · H2 Dirección y sistema de diseño (rama `cloud/h2-design`)

**Quedó**
- Dirección "libreta de cuadro chico": tinta azul petróleo sobre papel verdoso, verde = pagada, ámbar = pendiente. Schibsted Grotesk como única familia. Ver `docs/design/direction.md`.
- Tokens en `src/styles/tokens.css`, mapeados a shadcn y a Tailwind.
- Componentes en `src/components/cuadralo/` (ver `docs/design/components.md`) y `ui/card.tsx`.
- Landing real (`/`) con una ilustración de libreta donde una venta pasa de Pendiente a Pagada.
- Layout del panel (`/panel`, `/panel/ventas/nueva`, `/panel/mesa`) con KPIs en cero y estados vacíos. **Sin auth todavía.**
- `npm run typecheck` ahora corre `next typegen` primero (tipos de rutas).
- Verificación: lint ✅, typecheck ✅, test ✅ (8/8), build ✅, e2e ✅ (6/6), shots ✅. Contraste AA revisado.

**Falta**
- QR real de `/cobro/[id]` (H3) usa `QrPanel`.

---

## 2026-12-05 · cloud · H1 Andamiaje

**Quedó**
- Next.js 16.5 (App Router, Cache Components), TypeScript, Tailwind 4, ESLint.
- shadcn/ui base: `components.json`, `src/lib/utils.ts` (`cn`, `formatMXN`), `components/ui/button.tsx`, tokens neutrales en `globals.css` (H2 los reemplaza).
- `src/env.ts`: validación con zod, perezosa (el build no necesita secretos). `serverEnv()`, `peyEnv()`, `facturapiEnv()`, `firebaseAdminEnv()`, `clientEnv()`, `envStatus()`.
- `.env.example` sin valores; `.env*` ignorado salvo el ejemplo.
- `src/lib/firebase/admin.ts` (server-only) y `client.ts` (solo `NEXT_PUBLIC_*`), ambos con init perezoso.
- `GET /api/health` → `{ ok, env: { pey, firebase, facturapi } }` solo booleanos.
- Vitest (4 tests de env), Playwright (`e2e` smoke y `shots` de capturas).
- Verificación: lint ✅, typecheck ✅, test ✅ (4/4), build ✅, e2e ✅ (4/4), shots ✅.

**Notas técnicas**
- Con Cache Components, Next 16 **no** acepta `export const runtime`. Se actualizó `CLAUDE.md` §5 y §9.3.
- El agente `cloud` no alcanza `ui.shadcn.com` ni `api.vercel.com` desde su shell: componentes shadcn nuevos se agregan desde la compu de Diego (o a mano); el deploy va por el MCP de Vercel o por la integración Git.
- En contenedores con Chromium preinstalado: `$env:PW_CHROMIUM_PATH` / `PW_CHROMIUM_PATH` para Playwright.

**Deploy**
- Vercel (proyecto `cuadralo`, equipo de Diego), Production desde `main`: https://cuadralo-seven.vercel.app
- Verificado sin sesión: `/` carga la landing; `/api/health` → `{"ok":true,"env":{"pey":false,"firebase":false,"facturapi":false}}` (esperado: aún no hay env vars).

**Falta / bloqueos**
- Diego: crear proyecto Firebase y cargar env vars en Vercel (Preview y Production). Nada de pey todavía: falta conectar tienda y sacar API key.
