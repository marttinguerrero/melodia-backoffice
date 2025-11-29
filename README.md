# 🧹 Backoffice – Melodía

Aplicación web de Backoffice para administrar la plataforma Melodía (usuarios, catálogo de contenido, moderación y métricas).

Construida con Next.js (App Router), TypeScript y Material UI.  
Incluye un proxy interno (`/api/go/*`) para comunicarse con la User API (Go/Gin) evitando problemas de CORS y centralizando configuración por entorno.

👉 **Demo / Deploy:** https://x9zwj5kon6.execute-api.us-east-2.amazonaws.com/

👉 [Link al Backoffice](https://x9zwj5kon6.execute-api.us-east-2.amazonaws.com/)

---

## 🧭 Índice

1. [Contexto y propósito](#-contexto-y-propósito)
2. [Features principales](#-features-principales)
3. [Stack tecnológico y librerías clave](#️-stack-tecnológico-y-librerías-clave)
4. [Arquitectura y estructura del proyecto](#️-arquitectura-y-estructura-del-proyecto)
5. [Proxy interno `/api/go/*`](#-proxy-interno-apigo)
6. [Guía para desarrolladores](#-guía-para-desarrolladores)
  1. [Requisitos previos](#-requisitos-previos)
  2. [Inicio rápido con Docker (recomendado)](#-inicio-rápido-con-docker-recomendado)
  3. [Correr sin Docker](#-correr-sin-docker)
  4. [Variables de entorno](#-variables-de-entorno)
7.[Validaciones y calidad de código](#-validaciones-y-calidad-de-código)
8.[CI/CD y despliegue](#️-cicd-y-despliegue)
9.[Rutas y flujos principales](#-rutas-y-flujos-principales)
10.[Desafíos y decisiones técnicas](#-desafíos-y-decisiones-técnicas)
11.[Buenas prácticas](#-buenas-prácticas)

---

## 🧠 Contexto y propósito

El Backoffice es la herramienta interna que usan administradores para:

- 👤 Gestionar usuarios (bloquear/desbloquear, roles, eliminación).
- 🎵 Administrar el catálogo (canciones, playlists y colecciones).
- 📊 Visualizar métricas (usuarios activos, registros, retención, etc.).
- 🛡️ Acompañar tareas de moderación y auditoría (según evolucione el producto).

La app se integra principalmente con la **User API** (Go/Gin) mediante un **proxy interno** que facilita el desarrollo local y el deploy.

---

## 🌟 Features principales

### 🔎 Catálogo unificado

Canciones / Playlists / Colecciones con filtros por:

- Texto (título/artista/colección)
- Tipo de entidad
- Estado efectivo: Publicado / Programado / No disponible por región / Bloqueado admin

### 👥 Gestión de usuarios

- Tabla con búsqueda
- Bloquear / activar
- Cambiar rol (Oyente ↔ Artista)
- Eliminar usuario con confirmación
- Feedback con snackbar y diálogos consistentes

### 📊 Dashboard de métricas

- Tarjetas “live” con refresh
- Sparklines para tendencia
- Export a CSV
- Modal con desgloses

### 🛠️ UI consistente y rápida

- Material UI (tablas, forms, chips, alerts)
- Componentes reutilizables (ej: chips de estado)

---

## ⚙️ Stack tecnológico y librerías clave

### 🧱 Stack principal

- **Next.js (App Router)**: Routing por archivos, server capabilities (Route Handlers), buena DX, deploy simple con Docker.
- **TypeScript**: Tipado estático para contratos con APIs y refactors seguros.
- **Material UI (MUI)**: Componentes listos para uso, accesibilidad, theming y consistencia.

### 📚 Librerías / módulos típicos del proyecto

- `@mui/material`, `@mui/icons-material`
- `next/link`, routing App Router
- Libs propias: `src/lib/*` (backofficeApi, contentApi, metricsApi)
- Componentes UI: `src/app/components/*` (ej: EffectiveStatusChip)

---

## 🏗️ Arquitectura y estructura del proyecto

Estructura basada en:

- UI / Screens (App Router): `src/app/*`
- Integración backend: `src/lib/*`
- Componentes UI: `src/app/components/*`
- Proxy interno: `src/app/api/go/*`

Ejemplo:

```
src/
  app/
    admin/
      users/page.tsx
      catalog/page.tsx
      metrics/page.tsx
    api/go/[...path]/route.ts
    components/EffectiveStatusChip.tsx
  lib/
    backofficeApi.ts
    contentApi.ts
    metricsApi.ts
```

---

## 🔌 Proxy interno `/api/go/*`

### Qué hace

Request:

`GET /api/go/<ruta>` ➞ `GET <GO_API_BASE>/<ruta>`

Ejemplo:

`GET /api/go/backoffice/users` → `GET http://user-api:8080/backoffice/users`

### Por qué es útil

- Evita CORS desde el browser (el browser habla con Next).
- Centraliza la URL del backend en una variable (`GO_API_BASE`).
- Permite llamadas server-side.
- Facilita el cambio por entorno (local, staging, prod).

---

## 👩‍💼 Guía para desarrolladores

### ✅ Requisitos previos

- Docker y Docker Compose
- Make (opcional pero recomendado)
- Node.js 20+ (solo si se corre sin Docker)

### 🚀 Inicio rápido con Docker (recomendado)

#### Opcion A — Usando Make

```bash
make up-local
make down-local
```

- Construye la imagen `melodia-backoffice`
- Levanta en `http://localhost:3000`
- Proxy: `http://user-api:8080`
- Red docker compartida con la User API

##### Nota sobre la red Docker

Si se usa una red externa como `melodia-user-api_melodia-network`, levantar primero la user-api.

Manual:

```bash
docker network connect melodia-user-api_melodia-network melodia-backoffice
docker network create melodia-user-api_melodia-network  # si no existe
```

#### Opcion B — Docker Compose directo

Local:

```bash
docker build -f Dockerfile -t melodia-backoffice:latest .
docker compose -f docker-compose-local.yaml up -d --build
docker compose -f docker-compose-local.yaml logs -f backoffice
docker compose -f docker-compose-local.yaml down
```

Remoto:

```bash
export USER_URL=http://<HOST>:<PORT>
docker compose -f docker-compose-remote.yaml up -d --build
```

### 🧪 Correr sin Docker

```bash
npm install
npm run dev  # http://localhost:3000
npx tsc --noEmit
npm run lint
npm run build && npm start
```

Setear `GO_API_BASE` y `NEXT_PUBLIC_GO_API_BASE` según corresponda.

---

## 🔐 Variables de entorno

```env
GO_API_BASE=http://user-api:8080
NEXT_PUBLIC_GO_API_BASE=http://user-api:8080
```

Remoto:

```env
USER_URL=http://ec2-XX-XX-XX-XX.compute.amazonaws.com:8081
GO_API_BASE=${USER_URL}
NEXT_PUBLIC_GO_API_BASE=${USER_URL}
```

---

## 🔮 Validaciones y calidad de código

- TypeScript: contratos de datos
- ESLint: buenas prácticas, errores comunes
- Build obligatorio en CI

Comandos típicos:

```bash
npx tsc --noEmit
npm run lint
npm run build
```

---

## ♻️ CI/CD y despliegue

### 💪 CI — GitHub Actions

- `npm ci`
- `tsc --noEmit`
- `npm run lint`
- `npm run build` (envs dummy)

### 🚀 CD — Deploy con Docker

- GitHub Actions build + push Docker Hub
- Runner EC2 hace pull y corre el contenedor

---

## 📍 Rutas y flujos principales

- Home admin: `http://localhost:3000/admin`
- Usuarios: `http://localhost:3000/admin/users`
- Catálogo: `http://localhost:3000/admin/catalog`
- Métricas: `http://localhost:3000/admin/metrics`
- Proxy: `/api/go/backoffice/users`

---

## 🧠 Desafíos y decisiones técnicas

- Proxy interno: evitar CORS, estandarizar entornos
- Docker + red compartida para resolución por nombre
- UI con MUI: tablas, diálogos, feedback consistente
- Tipado fuerte: seguridad en evolución de APIs/modelos

---

## 🏆 Buenas prácticas

- Separar lógica de red en `src/lib/*`
- Componentes UI reutilizables
- Manejo de errores: mensaje para usuario + log dev
- Confirmaciones en acciones destructivas
- Helpers centralizados (`effectiveStatus`, etc.)

---

## ✅ En resumen

Este Backoffice es el panel de control de Melodía: administración interna rápida, consistente y mantenible, con un stack moderno y un proxy que simplifica la integración con el backend.
