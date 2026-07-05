package com.example.saludgestante.network

import com.example.saludgestante.model.ControlesGestacionalesResponse
import retrofit2.http.GET
import retrofit2.http.Header

interface ControlesGestacionalesApiService {

    /**
     * GET /api/mobile/controles-gestacionales
     *
     * Headers:
     *   Authorization: Bearer <token>
     *
     * Response:
     * {
     *   "controles": [
     *     {
     *       "id": "1",
     *       "numeroControl": 1,
     *       "tipoControl": "Control Gestacional",
     *       "fecha": "2025-03-15",
     *       "hora": "09:00",
     *       "profesional": "Dr. García",
     *       "estado": "pendiente",
     *       "semanasGestacion": 17
     *     },
     *     ...
     *   ]
     * }
     *
     * estado values: pendiente | confirmada | completada | cancelada
     */
    @GET("api/mobile/controles-gestacionales")
    suspend fun getControlesGestacionales(
        @Header("Authorization") authToken: String
    ): ControlesGestacionalesResponse
}
