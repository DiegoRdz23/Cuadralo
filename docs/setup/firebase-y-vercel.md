# Firebase y variables en Vercel (Diego)

Unos 15 minutos. Nada de esto se sube al repo. Los nombres de las variables son exactamente los de `src/env.ts` y `.env.example`.

## 1. Crear el proyecto de Firebase

1. Abre https://console.firebase.google.com y dale **Crear un proyecto** (o "Agregar proyecto").
2. Nombre: `cuadralo`. Google Analytics: **desactívalo** (no lo usamos).
3. Espera a que termine y entra al proyecto.

## 2. Authentication (email y contraseña)

1. Menú izquierdo: **Compilación → Authentication → Comenzar**.
2. Pestaña **Método de acceso** → **Correo electrónico/contraseña** → activa la primera opción (no la de "vínculo por correo") → **Guardar**.
3. Pestaña **Usuarios** → **Agregar usuario**. Crea la cuenta demo del panel, por ejemplo `demo@cuadralo.mx` con una contraseña nueva (no reutilices una tuya: irá en las instrucciones de prueba del hackatón). Guárdala en tu gestor de contraseñas.
4. Pestaña **Configuración → Dominios autorizados** → **Agregar dominio** → `cuadralo-seven.vercel.app`. (`localhost` ya viene.)

## 3. Firestore

1. **Compilación → Firestore Database → Crear base de datos**.
2. Edición **Standard**, ubicación **`nam5 (United States)`** (cerca de la región de Vercel, `iad1`). La ubicación no se puede cambiar después.
3. Modo: **producción** (bloquea todo desde el cliente). Las reglas reales llegan en H3/H4 desde el repo.

## 4. App web → variables `NEXT_PUBLIC_*`

1. Engrane ⚙️ (arriba a la izquierda) → **Configuración del proyecto** → pestaña **General**.
2. En "Tus apps", ícono **`</>`** (Web). Apodo: `cuadralo-web`. **No** marques Firebase Hosting. **Registrar app**.
3. Te muestra un bloque `firebaseConfig`. Copia solo estos cuatro valores (sin comillas):

| Variable | Campo de `firebaseConfig` |
|---|---|
| `NEXT_PUBLIC_FIREBASE_API_KEY` | `apiKey` |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | `authDomain` |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | `projectId` |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | `appId` |

Estos son públicos por diseño (van al navegador); la seguridad está en las reglas de Firestore.

## 5. Service account → variables de servidor

1. **Configuración del proyecto → Cuentas de servicio** → **Generar nueva clave privada** → **Generar clave**. Se descarga un `.json`.
2. **Guárdalo fuera del repo** (por ejemplo en `Descargas`). Nunca dentro de la carpeta `cuadralo`.
3. Saca los valores con PowerShell (ajusta la ruta):

```powershell
$sa = Get-Content "$HOME\Downloads\cuadralo-xxxxx-firebase-adminsdk-xxxxx.json" -Raw | ConvertFrom-Json
$sa.project_id        # → FIREBASE_PROJECT_ID
$sa.client_email      # → FIREBASE_CLIENT_EMAIL
$sa.private_key | Set-Clipboard   # → FIREBASE_PRIVATE_KEY (queda en el portapapeles)
```

**Cómo pegar `FIREBASE_PRIVATE_KEY` sin romperla:**
- Pega el contenido del portapapeles tal cual en el campo de valor de Vercel: empieza con `-----BEGIN PRIVATE KEY-----` y termina con `-----END PRIVATE KEY-----`. Vercel acepta valores de varias líneas.
- Sin comillas alrededor y sin espacios extra al inicio o al final.
- Si por error queda en una sola línea con `\n` literales, o con comillas, también funciona: `src/env.ts` lo corrige. Lo que **no** funciona es cortarla o perder las líneas BEGIN/END.

Cuando termines con Vercel y `.env.local`, borra el `.json` (o muévelo a tu gestor de contraseñas). Si alguna vez se filtra, en esa misma pantalla se revoca y se genera otra.

## 6. Cargar todo en Vercel

1. https://vercel.com → proyecto **cuadralo** → **Settings → Environment Variables**.
2. Agrega cada variable con **Environments: Production y Preview** marcados (Development no hace falta: lo cubre `.env.local`). En **Type**, elige **Secret** o **Config** según la tabla. Si Vercel avisa "Keep This Value Private" en una `NEXT_PUBLIC_*`, dale **Change to Config**: la config web de Firebase es pública por diseño.

| Variable | Valor | Type |
|---|---|---|
| `NEXT_PUBLIC_FIREBASE_API_KEY` | paso 4 | Config |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | paso 4 | Config |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | paso 4 | Config |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | paso 4 | Config |
| `FIREBASE_PROJECT_ID` | paso 5 | Config |
| `FIREBASE_CLIENT_EMAIL` | paso 5 | Secret |
| `FIREBASE_PRIVATE_KEY` | paso 5 | **Secret** |
| `NEXT_PUBLIC_APP_URL` | `https://cuadralo-seven.vercel.app` | Config |
| `DEMO_MODE` | `true` | Config |

Las de pey (`PEY_API_KEY`, `PEY_WEBHOOK_SECRET`, `PEY_API_BASE`) y `FACTURAPI_KEY` se agregan cuando existan, como **Secret**; `PEY_API_BASE` es opcional (default `https://api.pey.mx`).

Tip: Vercel permite pegar un bloque `CLAVE=valor` en el primer campo y separa todo solo; útil para las `NEXT_PUBLIC_*`. La private key pégala aparte.

3. Las variables nuevas **no aplican a deploys ya hechos**: ve a **Deployments**, en el último de Production dale **⋯ → Redeploy**.
4. Abre https://cuadralo-seven.vercel.app/api/health. Debe decir `"firebase": true`. Si sale `false`, revisa que estén las 7 de Firebase en **Production** y que hayas hecho redeploy.

## 7. `.env.local` en tu compu (PowerShell)

```powershell
Set-Location <ruta>\cuadralo
Copy-Item .env.example .env.local
notepad .env.local
```

Llena los mismos valores. Para la private key en `.env.local`, ponla **en una sola línea entre comillas dobles con `\n`**. Este comando te la deja lista en el portapapeles:

```powershell
'"' + ($sa.private_key -replace "`r?`n", '\n') + '"' | Set-Clipboard
```

Pega eso después de `FIREBASE_PRIVATE_KEY=`. Luego `npm run dev` y abre http://localhost:3000/api/health.

`.env.local` ya está en `.gitignore`; confírmalo con `git status` (no debe aparecer).

## 8. Reglas de Firestore (H3)

1. Firebase → **Firestore Database → Reglas**.
2. Borra lo que haya y pega el contenido de `firestore.rules` del repo. **Publicar**.
3. Registro de cuentas (`/registro`): necesita **Authentication → Configuración → Acciones del usuario → "Habilitar creación (registro)"** marcado. Si lo desmarcas, `/registro` dice "Por ahora no se pueden crear cuentas nuevas".
4. Quién puede cobrar: con `SELLER_EMAILS` vacío, **cualquier cuenta con sesión cobra con la llave de pey y la de Facturapi del equipo** (el dinero llega a la cuenta de la Integradora). Para que solo cobren las cuentas del equipo, agrega en Vercel `SELLER_EMAILS` (Config) con esos correos separados por coma; las demás cuentas entran al panel y ven el aviso "Conecta tu cuenta de pey para empezar a cobrar" (Próximamente) con el botón de cobrar deshabilitado; `POST /api/sales` les responde 403. **Para el hackatón deja `SELLER_EMAILS` con los correos del equipo y de la cuenta demo** (reglas 7.3(c) y 7.4).
