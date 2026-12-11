# Componentes previos y de terceros

> Requisito: reglas §10.1.5 y §9. Hay que declarar qué existía antes del hackatón y qué se construyó durante él; lo no declarado se presume construido durante el hackatón. El uso de IA no requiere declaración (§9.3), pero lo mencionamos por transparencia.
> Fuente: `package.json` y `package-lock.json` del repo al 10 dic 2026 (después de los PRs 19 a 24). Al cierre se copia a `THIRD_PARTY.md` en la raíz y se vuelve a revisar contra `package.json`.

## Construido durante el hackatón

Todo el código de este repositorio (app, API, modelo de datos, diseño, tests y documentación) se escribió durante Hackatón México 2026, a partir del 5 de diciembre de 2026, sobre la plantilla de `create-next-app`.

## Código previo del equipo

Ninguno por ahora. [PENDIENTE · pregunta abierta: ¿se reutilizó algo del sistema de facturación en C# de Silvestre? Si sí, declarar aquí qué parte, de cuándo es y cómo se adaptó; si no, dejar "Ninguno". Hasta hoy el repo no tiene código en C#: la facturación se escribió en TypeScript sobre el SDK de Facturapi.]

## Servicios externos

| Servicio | Para qué |
|---|---|
| **pey** (API CoDi, https://docs.pey.mx) | Crear los Mensajes de Cobro CoDi (`POST /codi/qr`) y recibir el webhook de pago |
| **Banxico CoDi / SPEI** | Red de pagos sobre la que opera pey |
| **Facturapi** (https://www.facturapi.io) | Timbrado de CFDI en modo de prueba (sin validez fiscal), envío por correo y descarga de PDF/XML |
| **Firebase** (Google) | Authentication (correo y contraseña) y Cloud Firestore (estado en vivo) |
| **Vercel** | Hosting y despliegue |
| **GitHub Actions** | CI: lint, tipos, tests, build y smoke e2e en cada PR |
| **Google Fonts** | Tipografía Schibsted Grotesk (SIL Open Font License 1.1), servida con `next/font` |

## Librerías de producción

| Paquete | Versión | Licencia | Uso |
|---|---|---|---|
| next | 16.5.0 | MIT | Framework (App Router, Route Handlers) |
| react, react-dom | 19.3.1 | MIT | UI |
| firebase | 13.4.0 | Apache-2.0 | SDK de cliente: Auth y Firestore en vivo |
| firebase-admin | 14.5.1 | Apache-2.0 | SDK de servidor: escrituras en Firestore |
| jose | 6.3.1 | MIT | Verificar los ID tokens de Firebase en el servidor |
| standardwebhooks | 1.4.2 | MIT | Verificar la firma del webhook de pey |
| qrcode | 1.5.4 | MIT | Dibujar el QR a partir del `qrString` de pey |
| facturapi | 6.1.0 | MIT | Cliente de Facturapi para CFDI |
| zod | 4.6.7 | MIT | Validación de entradas y variables de entorno |
| @radix-ui/react-slot | 1.5.1 | MIT | Base de componentes de shadcn/ui |
| class-variance-authority | 0.7.1 | Apache-2.0 | Variantes de componentes |
| clsx | 2.1.1 | MIT | Clases condicionales |
| tailwind-merge | 3.7.3 | MIT | Combinar clases de Tailwind |
| lucide-react | 1.88.0 | ISC | Íconos |
| server-only | 0.0.1 | MIT | Evitar que código de servidor llegue al navegador |

## Herramientas de desarrollo

| Paquete | Versión | Licencia | Uso |
|---|---|---|---|
| typescript | 5.9.3 | Apache-2.0 | Tipado |
| tailwindcss, @tailwindcss/turbopack | 4.3.3 | MIT | Estilos |
| tw-animate-css | 1.4.0 | MIT | Animaciones de Tailwind |
| eslint | 10.16.0 | MIT | Lint |
| eslint-config-next | 16.5.0 | MIT | Reglas de lint de Next.js |
| vitest, @vitest/coverage-v8 | 5.1.2 | MIT | Tests unitarios y cobertura |
| @playwright/test | 1.65.2 | Apache-2.0 | Smoke tests y capturas de pantalla |
| @types/node, @types/react, @types/react-dom, @types/qrcode | varias | MIT | Tipos de TypeScript |

## Código copiado o generado por herramientas

- **create-next-app** (Vercel, MIT): estructura inicial del proyecto.
- **shadcn/ui** (MIT, https://ui.shadcn.com): `components.json`, `src/lib/utils.ts` (`cn`) y los componentes de `src/components/ui/` siguen el patrón de shadcn/ui, adaptados a nuestros tokens de diseño.

## Asistencia de IA

Usamos Claude (Anthropic) como asistente de programación, diseño y redacción. Todo lo generado fue revisado e integrado por el equipo.
