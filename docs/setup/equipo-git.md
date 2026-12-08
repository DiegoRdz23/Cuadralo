# Trabajo en equipo con Git (8–12 dic)

Para Diego y Silvestre. Todo en **PowerShell** (Windows). Node 22+.

## 1. Primera vez (Silvestre, o una compu nueva)

```powershell
node -v; git --version
git config --global user.name  "Tu Nombre"
git config --global user.email "tu-correo-de-github@ejemplo.com"
git config --global core.autocrlf true
git config --global pull.ff only

Set-Location $HOME\Documents
git clone https://github.com/DiegoRdz23/Cuadralo.git cuadralo
Set-Location cuadralo
npm ci
Copy-Item .env.example .env.local
notepad .env.local   # pega los valores (ver sección 3)
npm run dev          # http://localhost:3000
```

## 2. Ya tienes el repo (Diego)

Antes, revisa que no tengas cambios sin guardar: `git status`. Si hay algo tuyo, haz commit en tu rama o `git stash`.

```powershell
Set-Location <ruta>\cuadralo
git fetch --prune
git switch main
git pull
npm ci
$keys = { param($f) Get-Content $f | Where-Object { $_ -match '^[A-Z_]+=' } | ForEach-Object { ($_ -split '=')[0] } }
Compare-Object (& $keys .env.local) (& $keys .env.example)
```

El `Compare-Object` muestra variables que están en `.env.example` y te faltan en `.env.local` (`=>`). Agrégalas a mano.

## 3. `.env.local`

- **Nunca** se sube (`.env*` está en `.gitignore`, salvo `.env.example`). Nunca pegues valores en commits, PRs, issues ni chats.
- Diego le pasa los valores a Silvestre por un canal privado (no por el repo ni por el chat del proyecto).
- Mínimo para levantar la app: las de Firebase (`FIREBASE_*` y `NEXT_PUBLIC_FIREBASE_*`), `NEXT_PUBLIC_APP_URL=http://localhost:3000` y `DEMO_MODE=true`.
- Para cobrar: `PEY_API_KEY` y `PEY_WEBHOOK_SECRET` (los de la key **de pruebas** en local). Para facturar: `FACTURAPI_KEY` (`sk_test_…`).
- `FIREBASE_PRIVATE_KEY` va entre comillas dobles, con los `\n` tal cual.
- Comprobación: con `npm run dev` corriendo, abre http://localhost:3000/api/health; debe decir `true` en lo que configuraste.

## 4. Convención de ramas y PRs

- `main` = lo que está en producción (https://cuadralo-seven.vercel.app). Nadie trabaja directo en `main`.
- Una rama por tarea, corta (horas, no días):
  - Personas: `diego/<hito>-<tema>`, `silvestre/<hito>-<tema>` (ej. `silvestre/h6-pdf-xml`).
  - Agentes: `cloud/<hito>-<tema>` y `local/<hito>-<tema>` (ver `CLAUDE.md` §2).
- Antes de empezar, márcate en `TASKS.md` (`- [ ] (silvestre) H5 · …`) para no pisarse.
- Al terminar:
  ```powershell
  npm run lint; npm run typecheck; npm test; npm run build
  git add -A; git commit -m "H5: short description in English"
  git push -u origin HEAD
  ```
  Abre el PR en GitHub hacia `main`. Vercel deja un preview en el PR: pruébalo ahí.
- Merge: **Squash and merge**, después de que el otro le dé un vistazo (o Diego, si es urgente). Borra la rama al fusionar.
- Si tu rama se quedó atrás de `main`:
  ```powershell
  git fetch; git merge origin/main   # no rebase en ramas ya publicadas
  ```
  Conflictos en `STATUS.md`/`TASKS.md`: deja las dos versiones.
- `STATUS.md`: una entrada fechada por sesión, la más reciente arriba.

## 5. Reparto

El reparto por día, los carriles de archivos y los nombres de rama están en `TASKS.md` → "Reparto 8–12 dic". Resumen: Diego con pey (cobro real, webhook, panel H5, demo, video, entregables); Silvestre con facturación (Facturapi real, UI de factura, Modo B H7), CI, e2e y accesibilidad final.
