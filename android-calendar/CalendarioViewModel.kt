package com.gestantes.app.ui.calendar

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.gestantes.app.data.api.RetrofitClient
import com.gestantes.app.data.model.CitaCalendario
import com.gestantes.app.data.model.ProgramacionAPI
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import java.util.Calendar

data class CalendarioUiState(
    val loading: Boolean = false,
    val error: String? = null,
    val allCitas: List<CitaCalendario> = emptyList(),
    val citasMostradas: List<CitaCalendario> = emptyList(),
    val citasPorDia: Map<String, List<CitaCalendario>> = emptyMap(),
    val currentYear: Int = Calendar.getInstance().get(Calendar.YEAR),
    val currentMonth: Int = Calendar.getInstance().get(Calendar.MONTH), // 0-indexed
    val selectedDay: String? = null  // "YYYY-MM-DD" o null para ver todo el mes
)

class CalendarioViewModel : ViewModel() {

    private val _uiState = MutableStateFlow(CalendarioUiState())
    val uiState: StateFlow<CalendarioUiState> = _uiState.asStateFlow()

    init {
        loadProgramaciones()
    }

    fun loadProgramaciones(gestanteId: String? = null) {
        viewModelScope.launch {
            _uiState.value = _uiState.value.copy(loading = true, error = null)
            try {
                val data = RetrofitClient.programacionService.getProgramaciones(gestanteId)
                val flat = flattenCitas(data)
                _uiState.value = updateFilters(_uiState.value.copy(loading = false, allCitas = flat))
            } catch (e: Exception) {
                _uiState.value = _uiState.value.copy(
                    loading = false,
                    error = e.message ?: "Error de conexión"
                )
            }
        }
    }

    fun selectDay(dayISO: String?) {
        _uiState.value = updateFilters(_uiState.value.copy(selectedDay = dayISO))
    }

    fun prevMonth() {
        val s = _uiState.value
        val cal = Calendar.getInstance().apply {
            set(Calendar.YEAR, s.currentYear)
            set(Calendar.MONTH, s.currentMonth)
            add(Calendar.MONTH, -1)
        }
        _uiState.value = updateFilters(
            s.copy(
                currentYear = cal.get(Calendar.YEAR),
                currentMonth = cal.get(Calendar.MONTH),
                selectedDay = null
            )
        )
    }

    fun nextMonth() {
        val s = _uiState.value
        val cal = Calendar.getInstance().apply {
            set(Calendar.YEAR, s.currentYear)
            set(Calendar.MONTH, s.currentMonth)
            add(Calendar.MONTH, 1)
        }
        _uiState.value = updateFilters(
            s.copy(
                currentYear = cal.get(Calendar.YEAR),
                currentMonth = cal.get(Calendar.MONTH),
                selectedDay = null
            )
        )
    }

    // ─── Private helpers ──────────────────────────────────────────────────────

    private fun updateFilters(state: CalendarioUiState): CalendarioUiState {
        val monthStr = "%04d-%02d".format(state.currentYear, state.currentMonth + 1)
        val citasDelMes = state.allCitas
            .filter { it.fechaISO.startsWith(monthStr) }
            .sortedBy { it.fechaISO }
        val citasPorDia = citasDelMes.groupBy { it.fechaISO }
        val citasMostradas = if (state.selectedDay != null)
            state.allCitas.filter { it.fechaISO == state.selectedDay }
        else
            citasDelMes

        return state.copy(citasMostradas = citasMostradas, citasPorDia = citasPorDia)
    }

    private fun flattenCitas(programaciones: List<ProgramacionAPI>): List<CitaCalendario> =
        programaciones.flatMap { p ->
            p.fechasProgramadas.map { c ->
                CitaCalendario(
                    id = c.id,
                    fechaISO = c.fechaISO,
                    hora = c.hora,
                    tipoControl = c.tipoControl,
                    profesional = c.profesional,
                    estado = c.estado,
                    numeroControl = c.numeroControl,
                    gestanteNombre = p.gestanteNombre,
                    gestanteId = p.gestanteId
                )
            }
        }
}
