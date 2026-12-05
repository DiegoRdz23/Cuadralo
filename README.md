# Cuádralo

Cobra con CoDi y amarra cada pago con su factura. Proyecto para Hackatón México 2026.

Cada venta nace con su propio cobro CoDi (API de pey). Cuando el cliente paga desde su banco, el webhook de pey indica qué venta se pagó; Cuádralo la marca como pagada en vivo y timbra el CFDI (Facturapi).

- Demo: https://cuadralo-seven.vercel.app
- Plan, reglas y arquitectura: [`CLAUDE.md`](./CLAUDE.md)
- Setup de Firebase y Vercel: [`docs/setup/firebase-y-vercel.md`](./docs/setup/firebase-y-vercel.md)
- Estado: [`STATUS.md`](./STATUS.md) · Pendientes: [`TASKS.md`](./TASKS.md)

## Correr en local (PowerShell)

```powershell
node -v                            # 22 o más
git clone https://github.com/DiegoRdz23/cuadralo.git
Set-Location cuadralo
npm install
Copy-Item .env.example .env.local  # llenar a mano, nunca subirlo
npm run dev                        # http://localhost:3000
```

Revisa la configuración en http://localhost:3000/api/health (solo responde `true`/`false`).

## Scripts

| Script | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` / `npm start` | Build y servidor de producción |
| `npm run lint` · `npm run typecheck` | ESLint y `tsc --noEmit` |
| `npm test` | Vitest |
| `npm run e2e` | Smoke con Playwright (levanta `npm start` si no hay servidor) |
| `npm run shots` | Capturas en `artifacts/shots/` para revisión de diseño |

Para Playwright en Windows, la primera vez: `npx playwright install chromium`.
