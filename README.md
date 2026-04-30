# Pixel IT Connect

Plataforma de soporte remoto auto-hospedada para Pixel IT. Soporte atendido con consentimiento explícito del cliente (código 6 dígitos por email/SMS).

## Stack

- **Frontend**: Next.js 16 (App Router)
- **API**: Express.js (puerto 3002)
- **Remote Desktop**: MeshCentral (puerto 443)
- **Email**: Resend
- **Design**: Pixel IT brand (Navy #1E2A5E, Cyan #15B9EE, Lime #8FC33F), Geist font, dark-first

## Requisitos

- Node.js 18+
- MeshCentral server corriendo en `D:\Dev\pixelit-remote-server`
- Resend API key

## Setup

```bash
cp .env.example .env
# Editar .env con las credenciales reales
npm install
```

## Desarrollo

```bash
# Solo frontend
npm run dev

# Solo API
npm run server

# Ambos
npm run dev:all
```

## Build

```bash
npm run build
npm start
```

## Estructura

```
src/
  app/                    # Next.js App Router
    (dashboard)/          # Layout + páginas protegidas
    login/                # Login page
  components/             # UI components (shadcn/ui)
  lib/                    # Utils, API client
server/
  routes/                 # API endpoints
    agents.js             # Descarga de agentes
    auth.js               # Autenticación
    clients.js            # Sincronización de clientes
    consent.js            # Códigos de consentimiento
    sessions.js           # Sesiones remotas
  middleware/             # Auth middleware
  scripts/                # Agent installer pipeline
  services/               # Email service (Resend)
```

## Licencia

Propietario — Pixel IT
