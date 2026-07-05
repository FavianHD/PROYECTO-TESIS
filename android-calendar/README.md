# Cronograma de Controles — Android Reference Files

## Archivos a copiar en tu proyecto Android Studio

### Estructura de destino

```
app/src/main/
├── java/com/gestantes/app/   ← cambia el paquete al tuyo
│   ├── data/
│   │   ├── model/ProgramacionModels.kt
│   │   └── api/
│   │       ├── ProgramacionApiService.kt
│   │       └── RetrofitClient.kt
│   │   └── sync/
│   │       ├── EtagSyncInterceptor.kt
│   │       ├── MobileSyncPrefs.kt
│   │       ├── PendingSyncWorker.kt
│   │       └── SyncScheduler.kt
│   └── ui/calendar/
│       ├── CalendarioFragment.kt
│       ├── CalendarioViewModel.kt
│       └── CitasAdapter.kt
└── res/
    ├── layout/
    │   ├── fragment_calendario.xml
    │   └── item_cita_calendario.xml
    └── drawable/
        └── badge_pink_rounded.xml
```

## Dependencias (agregar en app/build.gradle)

```groovy
// Retrofit + Gson
implementation 'com.squareup.retrofit2:retrofit:2.9.0'
implementation 'com.squareup.retrofit2:converter-gson:2.9.0'

// ViewModel + Coroutines
implementation 'androidx.lifecycle:lifecycle-viewmodel-ktx:2.7.0'
implementation 'androidx.lifecycle:lifecycle-runtime-ktx:2.7.0'
implementation 'org.jetbrains.kotlinx:kotlinx-coroutines-android:1.7.3'

// RecyclerView
implementation 'androidx.recyclerview:recyclerview:1.3.2'

// Material Design
implementation 'com.google.android.material:material:1.11.0'

// WorkManager (sincronizacion al recuperar internet)
implementation 'androidx.work:work-runtime-ktx:2.9.1'
```

## Permisos (AndroidManifest.xml)

```xml
<uses-permission android:name="android.permission.INTERNET" />
```

## URL del servidor

Edita `RetrofitClient.kt`:
- Emulador → `http://10.0.2.2:3000/`
- Dispositivo físico → `http://TU_IP_LOCAL:3000/`

## ViewBinding

Habilitar en `app/build.gradle`:

```groovy
android {
    buildFeatures { viewBinding = true }
}
```

## Activar modo offline-first

1. Inicializa el cliente una sola vez (por ejemplo en `Application.onCreate()`):

```kotlin
class GestantesApp : Application() {
    override fun onCreate() {
        super.onCreate()
        RetrofitClient.initialize(this)
    }
}
```

2. Cuando guardes una accion sin internet, encolala para sync posterior:

```kotlin
val payload = """
  {"gestanteId": 1, "mes": 4, "adherencia": {"hierro": true}}
""".trimIndent()

SyncScheduler.enqueuePendingAction(
    context = context,
    endpoint = "/api/suplementos/plan",
    method = "POST",
    payloadJson = payload,
    authToken = tokenMovil,
)
```

3. Para lecturas GET, puedes enviar una clave estable por endpoint y aprovechar ETag:

```kotlin
api.getProgramaciones(gestanteId = "1", syncKey = "programacion:gestante:1")
```

El interceptor agrega `If-None-Match` automaticamente y guarda nuevos ETag cuando el backend responde con `ETag`.
