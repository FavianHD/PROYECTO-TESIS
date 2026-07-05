package com.gestantes.app.data.api

import android.content.Context
import com.gestantes.app.data.sync.EtagSyncInterceptor
import okhttp3.OkHttpClient
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory
import java.util.concurrent.TimeUnit

object RetrofitClient {

    /**
     * IMPORTANTE: Cambia BASE_URL según tu entorno:
     *   - Emulador Android accediendo al PC: "http://10.0.2.2:3000/"
     *   - Dispositivo físico en la misma red: "http://192.168.X.X:3000/"
     *   - Producción: "https://tu-dominio.com/"
     */
    const val baseUrl = "http://10.0.2.2:3000/"

    @Volatile
    private var appContext: Context? = null

    @Volatile
    private var retrofit: Retrofit? = null

    /**
     * Llamar una vez desde Application.onCreate() para activar ETag/If-None-Match.
     */
    fun initialize(context: Context) {
        appContext = context.applicationContext
        synchronized(this) {
            retrofit = null
        }
    }

    private val loggingInterceptor = HttpLoggingInterceptor().apply {
        level = HttpLoggingInterceptor.Level.BODY
    }

    private fun buildHttpClient(): OkHttpClient {
        val builder = OkHttpClient.Builder()
            .addInterceptor(loggingInterceptor)
            .connectTimeout(30, TimeUnit.SECONDS)
            .readTimeout(30, TimeUnit.SECONDS)

        appContext?.let { ctx ->
            builder.addInterceptor(EtagSyncInterceptor(ctx))
        }

        return builder.build()
    }

    val rawClient: OkHttpClient
        get() = buildHttpClient()

    private fun getRetrofit(): Retrofit {
        retrofit?.let { return it }
        synchronized(this) {
            retrofit?.let { return it }
            val created = Retrofit.Builder()
                .baseUrl(baseUrl)
                .client(buildHttpClient())
                .addConverterFactory(GsonConverterFactory.create())
                .build()
            retrofit = created
            return created
        }
    }

    val programacionService: ProgramacionApiService
        get() = getRetrofit().create(ProgramacionApiService::class.java)
}
