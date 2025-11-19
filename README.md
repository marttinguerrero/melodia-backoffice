# Backoffice

Aplicación **Backoffice** para administración de la plataforma Melodía (usuarios, contenido, métricas).  
Construida con **Next.js (App Router)**, **TypeScript** y **Material UI**.  
Incluye un **proxy interno** (`/api/go/*`) para comunicarse con la **User API** (Go/Gin).

👉 [Link al Backoffice](https://x9zwj5kon6.execute-api.us-east-2.amazonaws.com/)

---

## Elección del Stack

- **Next.js (App Router) + TypeScript**: me da routing por archivos, APIs del lado servidor (Route Handlers) y tipado estático para evitar errores en contratos con la API. Es rápido de levantar y fácil de desplegar en Docker/CI.
- **Material UI**: acelera muchísimo el armado del backoffice (tablas, formularios, feedback). Es accesible, themable y consistente sin pelearme con estilos.
- **Docker + Compose + Make**: entorno reproducible, misma red que la User API, y comandos cortos (`make up-local/down-local`) para cualquiera del equipo.
- **CI/CD con GitHub Actions + Docker Hub**: pipeline simple (typecheck/lint/build) y deploy por imagen inmutable, sin sorpresas entre local y servidor.

---


## Requisitos Previos

- **Docker** y **Docker Compose**  
- **Make** (opcional, recomendado)  
- **Node.js 20+** (solo si querés correr sin Docker)

---

## 📍 Rutas del Backoffice

Una vez levantado:

- UI: `http://localhost:3000/`  
- Usuarios: `http://localhost:3000/admin/users`  
- Proxy → User API (ejemplo): `http://localhost:3000/api/go/backoffice/users`

> El proxy reenvía `/api/go/*` a la base definida por `GO_API_BASE` / `NEXT_PUBLIC_GO_API_BASE`.

---

## 🚀 Inicio Rápido con Docker

### Opción A — Usando **Make** (Recomendado)

El repo incluye un `Makefile`:

~~~bash
# Construir imagen y levantar entorno local
make up-local

# Parar y bajar contenedores
make down-local
~~~

Esto:
- Construye la imagen `melodia-backoffice:latest`
- Expone el servicio en `http://localhost:3000`
- Usa el proxy a `http://user-api:8080`
- Conecta a la red **externa** `melodia-user-api_melodia-network` (debe existir)

> **Importante**: la red `melodia-user-api_melodia-network` la crea el compose de la **user-api**.  
> Primero levantá la user-api con su `docker-compose-local.yaml` y luego el backoffice.  
> Si el backoffice ya está corriendo y no quedó en esa red:
> 
> ~~~bash
> docker network connect melodia-user-api_melodia-network melodia-backoffice
> ~~~
> 
> Si la red no existe:
> 
> ~~~bash
> docker network create melodia-user-api_melodia-network
> ~~~

### Opción B — **Docker Compose** directo

#### Con **User API local** (en la misma red Docker)

~~~bash
# 1) Build de la imagen
docker build -f ./Dockerfile -t melodia-backoffice:latest .

# 2) Levantar
docker compose -f docker-compose-local.yaml up -d --build

# 3) Logs
docker compose -f docker-compose-local.yaml logs -f backoffice

# 4) Bajar
docker compose -f docker-compose-local.yaml down
~~~

#### Con **User API remota** (EC2 u otro host)

1) Definí `USER_URL` **con protocolo y puerto** (ej.: `http://HOST:8081`):
~~~bash
export USER_URL=http://ec2-18-222-31-82.us-east-2.compute.amazonaws.com:8081
~~~

2) Levantá:
~~~bash
docker compose -f docker-compose-remote.yaml up -d --build
~~~

3) Navegá a `http://localhost:3000`.

---

## 🔧 Configuración

### Variables de entorno (proxy/cliente)

- `GO_API_BASE` → Base URL que usa el **proxy del servidor** (rutas Next API).
- `NEXT_PUBLIC_GO_API_BASE` → Base URL disponible en el **cliente** (React).
- `USER_URL` → (solo en remoto) apuntando a la user-api **con protocolo y puerto**.

**Ejemplo local (`docker-compose-local.yaml`)**
~~~yaml
environment:
  - NODE_ENV=production
  - GO_API_BASE=http://user-api:8080
  - NEXT_PUBLIC_GO_API_BASE=http://user-api:8080
~~~

**Ejemplo remoto (`docker-compose-remote.yaml` + `.env`)**
~~~yaml
environment:
  - NODE_ENV=production
  - GO_API_BASE=${USER_URL}
  - NEXT_PUBLIC_GO_API_BASE=${USER_URL}
~~~

~~~env
# .env (ejemplo)
USER_URL=http://ec2-18-222-31-82.us-east-2.compute.amazonaws.com:8081
~~~

---

## 🧩 Proxy interno (`/api/go/*`)

- Cualquier request a `/api/go/<ruta>` se **reenvía** a `GO_API_BASE`.
- Ej.: `GET /api/go/backoffice/users` → `GET <GO_API_BASE>/backoffice/users`.

Ventajas:
- Evitás CORS en el navegador.  
- Centralizás la base de la API en una sola var de entorno.  
- Podés hacer SSR/ISR sin exponer secretos al cliente.

---

## ⚙️ Desarrollo sin Docker

~~~bash
# Instalar dependencias
npm install

# Dev server
npm run dev
# → http://localhost:3000

# Type-check
npx tsc --noEmit

# Lint
npm run lint

# Build producción
npm run build

# Start (producción)
npm start
~~~

> En local, seteá `GO_API_BASE`/`NEXT_PUBLIC_GO_API_BASE` a `http://localhost:8081` si tu user-api expone 8081.

---

## 🩺 Health & Debug

**Backoffice responde**
~~~bash
curl -I http://localhost:3000
# HTTP/1.1 200 OK
~~~

**Proxy ve la User API**
~~~bash
curl -sS http://localhost:3000/api/go/backoffice/users | jq .
# {"result":[...], "count": N}
~~~

Si ves `ECONNREFUSED`:
- ¿La **user-api** está arriba y accesible?
- ¿Backoffice y user-api comparten la **misma red** Docker (local)?
- ¿`GO_API_BASE`/`NEXT_PUBLIC_GO_API_BASE` tienen **protocolo+puerto** correctos?

---


## 🧰 Makefile (objetivos)

~~~makefile
SHELL := /bin/bash
PWD := $(shell pwd)

all:

build-system:
	docker build -f ./Dockerfile -t "melodia-backoffice:latest" .
.PHONY: build-system

up-local: build-system
	docker compose -f docker-compose-local.yaml up -d --build --remove-orphans
.PHONY: up-local

down-local:
	docker compose -f docker-compose-local.yaml down
.PHONY: down-local
~~~

---

## 🔁 CI/CD

### CI — Build / Type-check / Lint (GitHub Actions)

Archivo: `.github/workflows/ci.yml`
~~~yml
name: CI (Backoffice)

on:
  push:
    branches: [ "**" ]
  pull_request:

concurrency:
  group: ci-${{ github.ref }}
  cancel-in-progress: true

jobs:
  build:
    name: Typecheck • Lint • Build
    runs-on: ubuntu-latest

    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version: "20"
          cache: "npm"

      - name: Install deps
        run: npm ci

      - name: Type check
        run: npx tsc --noEmit

      - name: Lint
        run: npm run lint

      - name: Build (Next.js)
        env:
          NEXT_TELEMETRY_DISABLED: "1"
          GO_API_BASE: "http://example.invalid"
          NEXT_PUBLIC_GO_API_BASE: "http://example.invalid"
        run: npm run build
~~~

### CD — Deploy en EC2 con Docker

Archivo: `.github/workflows/deploy.yml`
~~~yml
name: Deploy on EC2

on:
  push:
    branches:
      - main

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout Source
        uses: actions/checkout@v4
      - name: Login to Docker Hub
        uses: docker/login-action@v3
        with:
          username: ${{ secrets.DOCKER_USERNAME }}
          password: ${{ secrets.DOCKER_PASSWORD }}
      - name: Build docker image
        run: docker build -t jandresen99/melodia-backoffice .
      - name: Push image to docker hub
        run: docker push jandresen99/melodia-backoffice:latest
  deploy:
    needs: build
    runs-on: [self-hosted, melodia-backoffice]
    steps:
      - name: Pull docker image
        run: sudo docker pull jandresen99/melodia-backoffice:latest
      - name: Delete old container
        run: sudo docker rm -f melodia-backoffice
      - name: Run docker container
        run: |
          sudo docker run -d -p 8080:8080 --name melodia-backoffice \
            -e DATABASE_URL="${{ secrets.DATABASE_URL }}" \
            jandresen99/melodia-backoffice:latest
~~~



