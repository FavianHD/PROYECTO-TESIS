# Integracion movil Android

## Flujo de activacion

1. La gestante se registra en el sistema web.
2. El backend crea o renueva un acceso movil pendiente.
3. El backend envia un mensaje al buzon movil con un codigo de activacion.
4. La app Android consulta el buzon con DNI y telefono.
5. La usuaria ingresa el codigo en la app.
6. La app activa el acceso y recibe un token movil.
7. Con ese token la app consulta datos de la gestante, controles y suplementos.

## Endpoints disponibles

### 1. Consultar buzon movil
GET /api/mobile/inbox?dni=12345678&phone=987654321

Respuesta:
```json
{
  "participantId": "mobile:12345678",
  "participantName": "Maria Perez",
  "activationPending": true,
  "messages": [
    {
      "id": "...",
      "content": "Tu codigo de activacion para la app movil es 123456. Vigencia: 72 horas.",
      "type": "alert",
      "read": false,
      "createdAt": "2026-04-09T21:50:00.000Z"
    }
  ]
}
```

### 2. Reenviar activacion
POST /api/mobile/activation/request

Body:
```json
{
  "dni": "12345678",
  "phone": "987654321"
}
```

### 3. Activar acceso movil
POST /api/mobile/activation/activate

Body:
```json
{
  "dni": "12345678",
  "phone": "987654321",
  "activationCode": "123456",
  "deviceId": "android-device-001"
}
```

Respuesta:
```json
{
  "token": "mobile-uuid-token",
  "gestante": {
    "id": "1",
    "dni": "12345678",
    "nombres": "Maria",
    "apellidos": "Perez",
    "telefono": "987654321"
  }
}
```

### 4. Obtener perfil movil
GET /api/mobile/me
Authorization: Bearer mobile-uuid-token

Respuesta:
```json
{
  "gestante": {
    "id": "1",
    "dni": "12345678",
    "nombres": "Maria",
    "apellidos": "Perez",
    "telefono": "987654321",
    "direccion": "Chunchuquillo",
    "fechaRegistro": "2026-04-09",
    "semanasGestacion": 24,
    "fpp": "2026-08-20"
  },
  "controles": [],
  "suplementos": []
}
```

## Headers recomendados en Android
- Content-Type: application/json
- Accept: application/json
- Authorization: Bearer <token>

## Ejemplo rapido con HttpURLConnection
```java
URL url = new URL(baseUrl + "/api/mobile/me");
HttpURLConnection conn = (HttpURLConnection) url.openConnection();
conn.setRequestMethod("GET");
conn.setRequestProperty("Authorization", "Bearer " + token);
conn.setRequestProperty("Accept", "application/json");
```

## Nota
Este repositorio ya deja listo el backend. Para conectar directamente la app Android Studio en Java al flujo real, hace falta abrir tambien el proyecto Android y apuntar sus pantallas/login/servicios a estos endpoints.

## Modo offline-first (bajo consumo de internet, bateria y almacenamiento)

### Objetivo
- Ahorrar datos moviles y bateria.
- Mostrar informacion aunque no haya internet.
- Guardar acciones temporalmente y sincronizarlas cuando vuelva la conexion.

### 1) Sincronizacion inteligente en backend (ya implementado)
Los endpoints moviles principales ahora incluyen:
- `ETag`: huella del contenido actual.
- `Cache-Control: private, max-age=0, must-revalidate`.
- `X-Sync-At`: fecha de sincronizacion del servidor.

Endpoints con soporte de `304 Not Modified`:
- `GET /api/mobile/me`
- `GET /api/mobile/controles-gestacionales`
- `GET /api/mobile/recordatorios`

Si la app envia `If-None-Match` con el ultimo ETag, y no hubo cambios, el servidor responde `304` sin JSON. Esto reduce consumo de internet, CPU y bateria.

### 2) Estrategia recomendada en Android
1. Guardar cada respuesta en cache local (Room o SQLite) junto al `etag` y `syncedAt`.
2. Mostrar primero cache local para carga instantanea.
3. En segundo plano, consultar al servidor con `If-None-Match`.
4. Si llega `304`, mantener cache sin cambios.
5. Si llega `200`, actualizar cache local de forma atomica.
6. Para acciones sin internet (ejemplo: marcar adherencia de suplemento), guardar en una cola local `pending_sync`.
7. Ejecutar sincronizacion con WorkManager cuando haya red (`NetworkType.CONNECTED`) y bateria suficiente.

### 3) Politicas de ahorro recomendadas
- Evitar polling agresivo. Sincronizar por evento (abrir pantalla, pull-to-refresh, app foreground) y cada 4-8 horas en segundo plano.
- Comprimir payloads grandes (si se agrega gateway/proxy, habilitar gzip/br en responses).
- Limitar historial local: conservar 60-90 dias y depurar automaticamente.
- Usar reintentos exponenciales: 1m, 5m, 15m, 1h.

### 4) Estructura minima de cola local (sugerida)
Tabla `pending_sync`:
- `id` (uuid local)
- `endpoint` (ej. `/api/suplementos/plan`)
- `method` (`POST`/`PUT`)
- `payloadJson` (texto)
- `createdAt` (epoch)
- `retryCount` (int)
- `nextRetryAt` (epoch)

Flujo:
1. Usuario realiza accion sin internet.
2. Se guarda en `pending_sync` y se confirma en UI como "pendiente de envio".
3. WorkManager intenta enviar al recuperar conectividad.
4. Si la API responde OK, se elimina de cola.
5. Si falla, se actualiza `retryCount` y `nextRetryAt`.

### 5) Innovacion funcional sugerida
- "Modo ahorro materno": un selector en app para sincronizacion ultra-eficiente.
- "Resumen inteligente diario": una sola descarga compacta al dia con cambios clave.
- "Centro de sincronizacion": pantalla que muestre ultimo sync, pendientes y estado de red.

## Modificaciones concretas en la app movil (Android Studio)

Esta seccion describe exactamente que debes tocar en tu app Android real para activar la estrategia offline-first.

### A. Configuracion base (una sola vez)
1. Agregar dependencias en `app/build.gradle`:
  - `androidx.work:work-runtime-ktx:2.9.1`
  - Retrofit/OkHttp ya existentes.
2. Crear clase `Application` (si no existe) e inicializar red:
  - `RetrofitClient.initialize(this)` en `onCreate()`.
3. Registrar `android:name=".TuApplication"` en `AndroidManifest.xml`.

### B. Red y sincronizacion incremental
1. Copiar e integrar estas clases en tu proyecto Android:
  - `EtagSyncInterceptor`
  - `MobileSyncPrefs`
  - `PendingSyncWorker`
  - `SyncScheduler`
2. En `RetrofitClient`:
  - Agregar el interceptor `EtagSyncInterceptor` a OkHttp.
  - Exponer `baseUrl` y `rawClient` para el worker de cola.
3. En cada endpoint GET de alto trafico (perfil, controles, recordatorios):
  - Enviar header `X-Sync-Key` estable (ejemplo: `mobile:me:<idGestante>`).
  - Con eso la app reusa ETag por recurso y baja consumo de internet.

### C. Persistencia temporal local
1. Cuando el usuario haga acciones sin internet (POST/PUT/PATCH):
  - No bloquear la UI.
  - Guardar la accion con `SyncScheduler.enqueuePendingAction(...)`.
  - Mostrar estado visual: "Pendiente de sincronizar".
2. Al recuperar red o abrir app:
  - Llamar `SyncScheduler.scheduleNow(context, token)`.
3. Manejo de reintentos:
  - Mantener backoff exponencial (1m, 5m, 15m, 1h).

### D. Pantallas que debes modificar primero (prioridad)
1. Pantalla de login/sesion movil:
  - Tras obtener token, disparar `scheduleNow`.
2. Pantalla de controles gestacionales:
  - Consumir GET con `X-Sync-Key` fijo para aprovechar `304`.
3. Pantalla de suplementos/adherencia:
  - Si no hay internet, encolar POST y reflejar estado pendiente.
4. Pantalla de recordatorios:
  - Sincronizacion por evento (abrir pantalla y pull-to-refresh), evitando polling agresivo.

### E. Ajustes de UX y rendimiento
1. Mostrar "Ultima sincronizacion" usando `X-Sync-At`.
2. Mostrar contador de pendientes desde cola local.
3. Limpiar cache y cola antigua (60-90 dias) para ahorro de almacenamiento.

### F. Nota de integracion de paquetes
En los archivos de referencia hay ejemplos con paquetes `com.gestantes.app` y `com.example.saludgestante`.
En tu app real debes unificar al paquete oficial del proyecto para evitar imports rotos.
