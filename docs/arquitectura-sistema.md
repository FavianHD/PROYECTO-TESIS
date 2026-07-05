# Arquitectura del Sistema (Web + App Movil)

Este diagrama muestra la arquitectura completa incluyendo la app movil, backend, base de datos y servicios de sincronizacion offline-first.

```mermaid
flowchart LR

  %% ===== Clientes =====
  U1[Personal de Salud\nNavegador Web]
  U2[Gestante\nApp Movil Android]

  %% ===== Capa Frontend =====
  subgraph FE[Frontend]
    WEB[Next.js Web App\nPanel Admin / Dashboard]
    MOBILE[Android App\nOffline-First + Cola Temporal]
  end

  %% ===== Capa API =====
  subgraph API[Backend API - Next.js Route Handlers]
    AUTH[Auth\nlogin/register/otp]
    MOBILE_API[Mobile API\nme / controles / recordatorios]
    CORE[Modulos Clinicos\ngestantes, citas, programacion, suplementos, mensajes]
    SYNC[Sync Layer\nETag + If-None-Match + 304]
  end

  %% ===== Persistencia =====
  subgraph DATA[Datos]
    DB[(PostgreSQL)]
    ORM[Prisma ORM]
    LOCAL[(Storage Local Movil\ncache + pending_sync)]
  end

  %% ===== Integraciones =====
  subgraph EXT[Servicios Externos]
    SMS[Proveedor SMS / Twilio]
    FCM[Firebase Admin / Verificacion]
  end

  %% ===== Jobs =====
  subgraph WORKERS[Sincronizacion Movil]
    WM[WorkManager\nSync en segundo plano]
    RETRY[Backoff Exponencial\n1m 5m 15m 1h]
  end

  U1 --> WEB
  U2 --> MOBILE

  WEB --> AUTH
  WEB --> CORE

  MOBILE --> MOBILE_API
  MOBILE --> LOCAL

  MOBILE_API --> SYNC
  CORE --> SYNC

  AUTH --> ORM
  MOBILE_API --> ORM
  CORE --> ORM
  ORM --> DB

  AUTH --> SMS
  AUTH --> FCM

  MOBILE --> WM
  WM --> RETRY
  RETRY --> MOBILE_API
  WM --> LOCAL

  SYNC -. reduce trafico y bateria .- MOBILE
```

## Flujo de sincronizacion movil (resumen)

```mermaid
sequenceDiagram
  participant App as App Movil
  participant Local as Cache/Cola Local
  participant API as Backend Mobile API
  participant DB as PostgreSQL

  App->>Local: Leer datos cacheados
  Local-->>App: Mostrar datos inmediatos

  App->>API: GET /api/mobile/me + If-None-Match
  API->>DB: Consultar cambios
  alt Sin cambios
    API-->>App: 304 Not Modified
    App->>Local: Mantener cache
  else Con cambios
    API-->>App: 200 + JSON + ETag
    App->>Local: Actualizar cache
  end

  App->>Local: Guardar accion offline en pending_sync
  App->>App: Mostrar estado Pendiente de sincronizar
  App->>API: WorkManager envia cola cuando hay internet
  API-->>App: Confirmacion
  App->>Local: Eliminar pendiente sincronizado
```

## Exportar como imagen

1. Instala Mermaid CLI en tu entorno:
   - npm install -g @mermaid-js/mermaid-cli
2. Guarda el primer bloque en un archivo .mmd (opcional).
3. Exporta a PNG o SVG:
   - mmdc -i arquitectura.mmd -o arquitectura-sistema.png
   - mmdc -i arquitectura.mmd -o arquitectura-sistema.svg
