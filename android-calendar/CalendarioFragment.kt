package com.gestantes.app.ui.calendar

import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.view.Gravity
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.*
import androidx.core.content.ContextCompat
import androidx.core.view.isVisible
import androidx.fragment.app.Fragment
import androidx.fragment.app.viewModels
import androidx.lifecycle.lifecycleScope
import androidx.recyclerview.widget.LinearLayoutManager
import com.gestantes.app.databinding.FragmentCalendarioBinding
import kotlinx.coroutines.launch
import java.text.SimpleDateFormat
import java.util.*

class CalendarioFragment : Fragment() {

    private var _binding: FragmentCalendarioBinding? = null
    private val binding get() = _binding!!

    private val viewModel: CalendarioViewModel by viewModels()
    private val adapter = CitasAdapter()

    private val MESES_ES = arrayOf(
        "Enero","Febrero","Marzo","Abril","Mayo","Junio",
        "Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"
    )
    private val DIAS = listOf("L", "M", "X", "J", "V", "S", "D")

    override fun onCreateView(inflater: LayoutInflater, container: ViewGroup?, state: Bundle?): View {
        _binding = FragmentCalendarioBinding.inflate(inflater, container, false)
        return binding.root
    }

    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)

        // RecyclerView
        binding.rvCitas.apply {
            layoutManager = LinearLayoutManager(requireContext())
            adapter = this@CalendarioFragment.adapter
            isNestedScrollingEnabled = false
        }

        // Calendar day headers
        setupDayHeaders()

        // Navigation
        binding.btnPrevMes.setOnClickListener { viewModel.prevMonth() }
        binding.btnNextMes.setOnClickListener { viewModel.nextMonth() }

        // FAB → navigate to programación (implementa según tu nav graph)
        binding.fabNuevaCita.setOnClickListener {
            Toast.makeText(requireContext(), "Ir a Programación", Toast.LENGTH_SHORT).show()
        }

        // Observe state
        viewLifecycleOwner.lifecycleScope.launch {
            viewModel.uiState.collect { state -> renderState(state) }
        }
    }

    // ─── Setup ────────────────────────────────────────────────────────────────

    private fun setupDayHeaders() {
        DIAS.forEach { day ->
            binding.glDiasHeader.addView(
                TextView(requireContext()).apply {
                    text = day
                    textAlignment = View.TEXT_ALIGNMENT_CENTER
                    setTextColor(0xFF9CA3AF.toInt())
                    textSize = 12f
                    layoutParams = GridLayout.LayoutParams().apply {
                        width = 0
                        columnSpec = GridLayout.spec(GridLayout.UNDEFINED, 1f)
                    }
                }
            )
        }
    }

    // ─── Render ───────────────────────────────────────────────────────────────

    private fun renderState(state: CalendarioUiState) {
        binding.progressBar.isVisible = state.loading

        if (state.error != null) {
            Toast.makeText(requireContext(), state.error, Toast.LENGTH_LONG).show()
        }

        // Header
        binding.tvMesAnio.text = "${MESES_ES[state.currentMonth]} ${state.currentYear}"

        // Calendar grid
        buildCalendarGrid(state)

        // Citas list
        val lista = state.citasMostradas
        binding.rvCitas.isVisible  = lista.isNotEmpty() && !state.loading
        binding.layoutEmpty.isVisible = lista.isEmpty() && !state.loading
        adapter.submitList(lista)

        // Citas header text + badge
        val selectedParts = state.selectedDay?.split("-")
        val headerText = if (state.selectedDay != null && selectedParts != null) {
            val d = selectedParts.getOrNull(2)?.toIntOrNull() ?: 0
            val m = (selectedParts.getOrNull(1)?.toIntOrNull() ?: 1) - 1
            "Citas del $d de ${MESES_ES[m]}"
        } else {
            "Citas de ${MESES_ES[state.currentMonth]}"
        }
        binding.tvCitasHeader.text = headerText
        val count = lista.size
        binding.tvCitasCount.text = "$count Cita${if (count != 1) "s" else ""}"
    }

    private fun buildCalendarGrid(state: CalendarioUiState) {
        binding.glCalendar.removeAllViews()

        val todayISO = SimpleDateFormat("yyyy-MM-dd", Locale.getDefault()).format(Date())
        val cal = Calendar.getInstance().apply {
            set(Calendar.YEAR, state.currentYear)
            set(Calendar.MONTH, state.currentMonth)
            set(Calendar.DAY_OF_MONTH, 1)
        }

        // Monday-first offset (0=Mon…6=Sun)
        var offset = cal.get(Calendar.DAY_OF_WEEK) - Calendar.MONDAY
        if (offset < 0) offset += 7

        val daysInMonth = cal.getActualMaximum(Calendar.DAY_OF_MONTH)
        val density = resources.displayMetrics.density

        // Empty cells
        repeat(offset) { binding.glCalendar.addView(emptyCell()) }

        // Day cells
        for (day in 1..daysInMonth) {
            val iso = "%04d-%02d-%02d".format(state.currentYear, state.currentMonth + 1, day)
            val isSelected = iso == state.selectedDay
            val isToday    = iso == todayISO
            val dayCitas   = state.citasPorDia[iso] ?: emptyList()

            // Container (day number + dots)
            val container = FrameLayout(requireContext()).apply {
                layoutParams = GridLayout.LayoutParams().apply {
                    width = 0
                    columnSpec = GridLayout.spec(GridLayout.UNDEFINED, 1f)
                }
            }

            // Day number TextView
            val tvDay = TextView(requireContext()).apply {
                text = day.toString()
                textAlignment = View.TEXT_ALIGNMENT_CENTER
                textSize = 13f
                setPadding(0, (6 * density).toInt(), 0, if (dayCitas.isNotEmpty()) 0 else (6 * density).toInt())
                gravity = Gravity.CENTER_HORIZONTAL

                background = when {
                    isSelected -> GradientDrawable().apply {
                        shape = GradientDrawable.OVAL
                        setColor(0xFF0D9488.toInt()) // teal
                    }
                    isToday -> GradientDrawable().apply {
                        shape = GradientDrawable.OVAL
                        setColor(0xFFCCFBF1.toInt()) // teal-100
                        setStroke((1 * density).toInt(), 0xFF0D9488.toInt())
                    }
                    else -> null
                }
                setTextColor(
                    when {
                        isSelected -> 0xFFFFFFFF.toInt()
                        isToday    -> 0xFF0D9488.toInt()
                        else       -> 0xFF111827.toInt()
                    }
                )
                setOnClickListener {
                    viewModel.selectDay(if (state.selectedDay == iso) null else iso)
                }
                layoutParams = FrameLayout.LayoutParams(
                    FrameLayout.LayoutParams.MATCH_PARENT,
                    FrameLayout.LayoutParams.WRAP_CONTENT
                )
            }
            container.addView(tvDay)

            // Colored dots below day number
            if (dayCitas.isNotEmpty()) {
                val dotsRow = LinearLayout(requireContext()).apply {
                    orientation = LinearLayout.HORIZONTAL
                    gravity = Gravity.CENTER
                    layoutParams = FrameLayout.LayoutParams(
                        FrameLayout.LayoutParams.MATCH_PARENT,
                        FrameLayout.LayoutParams.WRAP_CONTENT,
                        Gravity.BOTTOM
                    ).apply { bottomMargin = (2 * density).toInt() }
                }
                dayCitas.take(3).forEach { cita ->
                    val dotColor = if (isSelected) 0xFFFFFFFF.toInt() else tipoToColor(cita.tipoControl)
                    dotsRow.addView(View(requireContext()).apply {
                        background = GradientDrawable().apply {
                            shape = GradientDrawable.OVAL
                            setColor(dotColor)
                        }
                        layoutParams = LinearLayout.LayoutParams(
                            (5 * density).toInt(), (5 * density).toInt()
                        ).apply { setMargins((2 * density).toInt(), 0, (2 * density).toInt(), 0) }
                    })
                }
                container.addView(dotsRow)
            }

            binding.glCalendar.addView(container)
        }
    }

    private fun emptyCell() = View(requireContext()).apply {
        layoutParams = GridLayout.LayoutParams().apply {
            width = 0
            columnSpec = GridLayout.spec(GridLayout.UNDEFINED, 1f)
            rowSpec   = GridLayout.spec(GridLayout.UNDEFINED, 1f)
            height    = (40 * resources.displayMetrics.density).toInt()
        }
    }

    private fun tipoToColor(tipo: String): Int = when (tipo) {
        "Control Gestacional"                    -> 0xFF0D9488.toInt()
        "Medicina General"                       -> 0xFFEC4899.toInt()
        "Ecografia", "Ecografia Control"         -> 0xFF3B82F6.toInt()
        "Laboratorio"                            -> 0xFFF97316.toInt()
        "Nutricion"                              -> 0xFFA855F7.toInt()
        "Control Prenatal"                       -> 0xFFF43F5E.toInt()
        else                                     -> 0xFF6B7280.toInt()
    }

    override fun onDestroyView() {
        super.onDestroyView()
        _binding = null
    }
}
