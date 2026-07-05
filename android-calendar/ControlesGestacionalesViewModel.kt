package com.example.saludgestante.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.saludgestante.model.ControlGestacional
import com.example.saludgestante.network.RetrofitClient
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch

sealed class ControlesUiState {
    object Loading : ControlesUiState()
    data class Success(val controles: List<ControlGestacional>) : ControlesUiState()
    data class Error(val message: String) : ControlesUiState()
}

class ControlesGestacionalesViewModel : ViewModel() {

    private val _uiState = MutableStateFlow<ControlesUiState>(ControlesUiState.Loading)
    val uiState: StateFlow<ControlesUiState> = _uiState

    // Tracks which card IDs are expanded
    private val _expandedIds = MutableStateFlow<Set<String>>(emptySet())
    val expandedIds: StateFlow<Set<String>> = _expandedIds

    fun loadControles(token: String) {
        viewModelScope.launch {
            _uiState.value = ControlesUiState.Loading
            try {
                val api = RetrofitClient.instance.create(
                    com.example.saludgestante.network.ControlesGestacionalesApiService::class.java
                )
                val response = api.getControlesGestacionales("Bearer $token")
                _uiState.value = ControlesUiState.Success(response.controles)
            } catch (e: Exception) {
                _uiState.value = ControlesUiState.Error(
                    e.message ?: "Error al obtener controles gestacionales"
                )
            }
        }
    }

    fun toggleExpand(id: String) {
        val current = _expandedIds.value.toMutableSet()
        if (current.contains(id)) current.remove(id) else current.add(id)
        _expandedIds.value = current
    }
}
