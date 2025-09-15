# melodia-backoffice

Frontend **Backoffice** para administración de usuarios, catálogo y métricas de **Melodía**.  
Construido con **Next.js (App Router)**, **TypeScript** y **Material UI**.  
Incluye un **proxy interno** que redirige llamadas a la **User API (Go/Gin)**.

---

## ✅ Requisitos

- Node.js 20.x + npm (si querés correrlo sin Docker)  
- Docker y Docker Compose  
- Make

---

## 📂 Estructura

```
src/
  app/
    admin/
      users/page.tsx        # Tabla de usuarios
    api/
      go/[...path]/route.ts # Proxy catch-all → User API
Dockerfile
docker-compose-local.yaml
docker-compose-remote.yaml
Makefile
```

---

## ⚙️ Variables de Entorno

- `GO_API_BASE` → URL de la User API para el **servidor** (Next.js proxy).  
- `NEXT_PUBLIC_GO_API_BASE` → URL accesible en el **cliente** (React).  
- `USER_URL` → (solo en remoto) URL de la instancia de la User API.

Ejemplo `.env`:

```env
USER_URL=http://ec2-18-222-31-82.us-east-2.compute.amazonaws.com:8081
```

---

## 🚀 Correr con Makefile

### Levantar en local
```bash
make up-local
```
Esto ejecuta:
1. `docker build` de la imagen `melodia-backoffice:latest`  
2. `docker compose -f docker-compose-local.yaml up -d`  

👉 Accedé en: [http://localhost:3000](http://localhost:3000)

### Bajar contenedores
```bash
make down-local
```

---

## 🐳 Docker Compose

### Local
`docker-compose-local.yaml` ya está configurado para conectarse al backend `user-api` en la red `melodia-user-api_melodia-network`.

### Remoto
`docker-compose-remote.yaml` toma `USER_URL` del `.env` y expone el backoffice en el puerto 3000.

Levantar en remoto:
```bash
export USER_URL=http://ec2-18-222-31-82.us-east-2.compute.amazonaws.com:8081
docker compose -f docker-compose-remote.yaml up -d --build
```

---

## 🔌 Endpoints del Front

- `http://localhost:3000/admin/users` → Tabla de usuarios  
- `http://localhost:3000/admin/songs` → Tabla de canciones  
- `http://localhost:3000/api/go/backoffice/users` → Proxy hacia la User API  

---

## 🧪 CI con GitHub Actions

`.github/workflows/ci.yml`

```yml
name: CI (Backoffice)

on:
  push:
    branches: [ "**" ]
  pull_request:

jobs:
  build:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "20"
          cache: "npm"

      - run: npm ci
      - run: npx tsc --noEmit
      - run: npm run lint
      - run: npm run build
        env:
          NEXT_TELEMETRY_DISABLED: "1"
          GO_API_BASE: "http://example.invalid"
          NEXT_PUBLIC_GO_API_BASE: "http://example.invalid"
```

---

## 🔍 Debug rápido

```bash
# probar proxy local
curl http://localhost:3000/api/go/backoffice/users

# logs del contenedor
docker logs -f melodia-backoffice
```
