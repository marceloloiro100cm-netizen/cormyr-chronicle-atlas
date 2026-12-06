# Cormyr Chronicle Atlas

🌐 **Leia em / Read in / Leer en:** [Português (Brasil)](README.md) · [English](README.en.md) · [Español](README.es.md)

Sitio oficial de la campaña de rol **Cormyr (Forgotten Realms)**, que reúne el archivo público del reino ([atlas.cormyr.com.br](https://atlas.cormyr.com.br/cormyr/index.html)), el periódico **A Folha Sem Selo** (`/jornal`) y el **Consejo de los Jugadores** (`/auth` → `/firebase-access`).

- **Sitio en producción:** https://atlas.cormyr.com.br/cormyr/index.html
- **Alojamiento y backend:** Firebase App Hosting ([`apphosting.yaml`](apphosting.yaml)), Firebase Auth (correo/contraseña + inicio de sesión con Google), Cloud Firestore y Cloud Storage.
- **Rama principal:** `main` (despliegue automático mediante Firebase App Hosting).

---

## Arquitectura y Estructura de Carpetas

| Ruta | Responsabilidad |
| --- | --- |
| `public/cormyr/` | Archivo público estático (HTML, CSS, JS, 11 regiones, 173 casas, calendario de Harptos y banda sonora) |
| `public/spy-portraits/`, `public/maps/`, `public/assets/`, `public/battle/`, `public/newspaper/` | Medios optimizados del Consejo, unidades militares, mapas y grabados |
| `src/routes/` | Rutas de TanStack Start (`/auth`, `/firebase-access`, `/jornal`, `/reset-password`) y APIs del lado del servidor (`/api/firebase-*`, `/api/public/*`) |
| `src/lib/firebase/admin.server.ts` | Singleton compartido del Firebase Admin SDK (Auth, Firestore y Storage) |
| `src/lib/firebase-workspace/` | Adaptador operativo del Consejo en Firestore (caché de tablas inmutables, overlays filtrados, registros y economía) |
| `src/lib/` | Motores puros de reglas de juego (Casas Nobles, Prosperidad, Misivas, Hub Temporal, Espionaje, Periódico, Batalla) |
| `src/components/` | Interfaz del Consejo (Jugadores, Narrador y Redactor Jefe), con división de código por pestaña |
| `firebase/` | Reglas de producción (`firestore.rules`, `storage.rules` — deny-all para el Client SDK), `firestore.indexes.json` y configuración de emuladores |
| `src/server/firebase/` | Servicios Firebase del lado del servidor usados por la app y sus pruebas unitarias de contrato |
| `scripts/firebase/` | CLIs operativos, diagnósticos y herramientas del emulador |
| `docs/` | Documentación viva de operación, despliegue e inicio de sesión con Google (ver [`docs/README.md`](docs/README.md)) |
| `drizzle/` | Migraciones SQL históricas usadas por la suite de regresión de contratos del CI |
| `.github/workflows/` | Workflows esenciales de CI (`validate.yml`, `build-check.yml`) y monitoreo operativo |

**Stack:** React 19, TypeScript, TanStack Start + Nitro (`node-server`), Vite, Tailwind CSS, Firebase Admin SDK, Firebase Auth Web SDK (cargado bajo demanda para iniciar sesión con Google) y Vitest.

---

## Desarrollo Local

Requisitos: **Node.js 22+** y **Bun 1.3.3** (usado en CI).

~~~bash
# Instalar dependencias (lockfile versionado: bun.lock + package-lock.json)
bun install --frozen-lockfile

# Servidor de desarrollo
bun run dev
~~~

### Validación Antes de Abrir un PR

~~~bash
# Build de producción (genera src/routeTree.gen.ts)
bun run build

# Verificación de tipos
bunx tsc --noEmit

# Control de privacidad del repositorio público
node scripts/verify-public-repo.mjs

# Pruebas unitarias (scripts + Vitest)
node --test scripts/*.test.mjs
node --test scripts/firebase/*.test.mjs
node --test src/server/firebase/*.test.mjs
bun run test
~~~

---

## Publicación y Operación en Firebase

1. Crea una rama a partir de `main` y abre un Pull Request.
2. Espera a que el workflow **Validate** esté en verde antes de hacer merge.
3. Al hacer merge a `main`, **Firebase App Hosting** compila (`npm run build`) y despliega la nueva revisión automáticamente a partir de [`apphosting.yaml`](apphosting.yaml).
4. **Inicio de sesión con Google:** Consulta el paso a paso completo de la consola de Firebase y de la vinculación self-service en [`docs/firebase/GOOGLE-LOGIN-2026-11-20.md`](docs/firebase/GOOGLE-LOGIN-2026-11-20.md).

> **Historial de migración (2024–2026):** Los logs antiguos de lotes, workflows desechables de migración y documentos del período Lovable/Supabase se preservaron íntegramente en el tag Git `archive/pre-cleanup-2026-11-26`.

---

## Seguridad del Repositorio Público

Este repositorio es **público**. Nunca subas commits con:
- Secretos, claves JSON de cuenta de servicio o archivos `.env` reales (usa secretos de App Hosting mediante `firebase apphosting:secrets:set`).
- Correos privados de jugadores, contraseñas, misivas, fichas privadas o material reservado del Narrador.
- Consulta [`AGENTS.md`](AGENTS.md) antes de modificar reglas de acceso, el Hub Temporal, la economía de las Casas o el Periódico.

### Aviso de Contenido de Fans

Cormyr Chronicle Atlas es un proyecto de fans no oficial, sin el respaldo de Wizards of the Coast. *Forgotten Realms* y los materiales relacionados pertenecen a sus respectivos titulares.

---

**Mantenimiento de la documentación:** Al actualizar el README del proyecto, actualiza conjuntamente las versiones en portugués, inglés y español.
