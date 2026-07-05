# Checklist de implementacion en app movil (offline-first)

## 1) Inicializacion
- [ ] Crear clase Application de la app (si no existe).
- [ ] Llamar RetrofitClient.initialize(this) en onCreate().
- [ ] Registrar android:name en AndroidManifest.xml.

## 2) Dependencias
- [ ] Agregar androidx.work:work-runtime-ktx:2.9.1.
- [ ] Verificar Retrofit + Gson + OkHttp + Coroutines.

## 3) Networking inteligente
- [ ] Integrar EtagSyncInterceptor en OkHttp.
- [ ] Agregar X-Sync-Key en GET de /api/mobile/me.
- [ ] Agregar X-Sync-Key en GET de /api/mobile/controles-gestacionales.
- [ ] Agregar X-Sync-Key en GET de /api/mobile/recordatorios.

## 4) Cola temporal offline
- [ ] Integrar MobileSyncPrefs para pending_sync.
- [ ] En acciones POST/PUT/PATCH sin internet, usar SyncScheduler.enqueuePendingAction(...).
- [ ] Mostrar en UI estado "Pendiente de sincronizar".

## 5) Sincronizacion en segundo plano
- [ ] Integrar PendingSyncWorker.
- [ ] Programar SyncScheduler.scheduleNow(...) en login exitoso.
- [ ] Programar SyncScheduler.scheduleNow(...) al volver a foreground.

## 6) UX de bajo consumo
- [ ] Mostrar "Ultima sincronizacion" (header X-Sync-At).
- [ ] Mostrar cantidad de pendientes de cola local.
- [ ] Evitar polling agresivo, usar sync por evento + refresh manual.

## 7) Validacion
- [ ] Probar sin internet: crear/editar datos y confirmar que se encolan.
- [ ] Rehabilitar internet y verificar envio automatico.
- [ ] Confirmar respuestas 304 en GET sin cambios.
- [ ] Confirmar menor consumo de datos y bateria en pruebas internas.
