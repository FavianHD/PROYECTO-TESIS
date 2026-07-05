package com.example.saludgestante.model

import com.google.gson.annotations.SerializedName

data class ControlGestacional(
    @SerializedName("id")           val id: String,
    @SerializedName("numeroControl") val numeroControl: Int,
    @SerializedName("tipoControl")  val tipoControl: String,
    @SerializedName("fecha")        val fecha: String,      // "YYYY-MM-DD"
    @SerializedName("hora")         val hora: String,       // "HH:MM"
    @SerializedName("profesional")  val profesional: String,
    @SerializedName("estado")       val estado: String,     // pendiente | confirmada | completada | cancelada
    @SerializedName("semanasGestacion") val semanasGestacion: Int
)

data class ControlesGestacionalesResponse(
    @SerializedName("controles") val controles: List<ControlGestacional>
)
