package com.gestantes.app.data.api

import com.gestantes.app.data.model.ProgramacionAPI
import retrofit2.http.GET
import retrofit2.http.Header
import retrofit2.http.Query

interface ProgramacionApiService {

    /**
     * GET /api/programacion
     * Devuelve todas las programaciones. Filtra por gestante si se pasa gestanteId.
     */
    @GET("api/programacion")
    suspend fun getProgramaciones(
        @Query("gestanteId") gestanteId: String? = null,
        @Header("X-Sync-Key") syncKey: String = "programacion:list"
    ): List<ProgramacionAPI>
}
