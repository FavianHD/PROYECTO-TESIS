package com.gestantes.app.data.model

// ─── API response models ──────────────────────────────────────────────────────

data class CitaAPI(
    val id: String,
    val fechaISO: String,        // "YYYY-MM-DD"
    val fecha: String,           // "lunes, 5 de enero"
    val hora: String,            // "HH:MM"
    val tipoControl: String,
    val profesional: String,
    val estado: String,          // "Pendiente" | "Confirmada" | "Completada" | "Cancelada"
    val numeroControl: Int
)

data class ProgramacionAPI(
    val id: String,
    val gestanteId: String,
    val gestanteNombre: String,
    val tipoControl: String,
    val profesionalResponsable: String,
    val estado: String,          // "Activa" | "Completada" | "Cancelada"
    val fechasProgramadas: List<CitaAPI>
)

// ─── Flat UI model ────────────────────────────────────────────────────────────

data class CitaCalendario(
    val id: String,
    val fechaISO: String,        // "YYYY-MM-DD"
    val hora: String,            // "HH:MM"
    val tipoControl: String,
    val profesional: String,
    val estado: String,
    val numeroControl: Int,
    val gestanteNombre: String,
    val gestanteId: String
)
