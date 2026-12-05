# STATUS — Cuádralo

Una entrada por sesión, la más reciente arriba.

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
