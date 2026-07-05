package com.gestantes.app.ui.calendar

import android.graphics.drawable.GradientDrawable
import android.view.LayoutInflater
import android.view.ViewGroup
import androidx.core.content.ContextCompat
import androidx.recyclerview.widget.DiffUtil
import androidx.recyclerview.widget.ListAdapter
import androidx.recyclerview.widget.RecyclerView
import com.gestantes.app.R
import com.gestantes.app.data.model.CitaCalendario
import com.gestantes.app.databinding.ItemCitaCalendarioBinding

class CitasAdapter : ListAdapter<CitaCalendario, CitasAdapter.ViewHolder>(DIFF) {

    private val MESES_CORTO = arrayOf(
        "ENE","FEB","MAR","ABR","MAY","JUN",
        "JUL","AGO","SEP","OCT","NOV","DIC"
    )

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int) = ViewHolder(
        ItemCitaCalendarioBinding.inflate(LayoutInflater.from(parent.context), parent, false)
    )

    override fun onBindViewHolder(holder: ViewHolder, position: Int) = holder.bind(getItem(position))

    inner class ViewHolder(private val b: ItemCitaCalendarioBinding) :
        RecyclerView.ViewHolder(b.root) {

        fun bind(cita: CitaCalendario) {
            val parts = cita.fechaISO.split("-")
            val day   = parts.getOrNull(2)?.toIntOrNull() ?: 0
            val m     = (parts.getOrNull(1)?.toIntOrNull() ?: 1) - 1

            b.tvDia.text  = day.toString()
            b.tvMes.text  = if (m in 0..11) MESES_CORTO[m] else ""
            b.tvHora.text = cita.hora
            b.tvTipoControl.text    = cita.tipoControl
            b.tvProfesional.text    = cita.profesional
            b.tvGestante.text       = "\uD83D\uDC64 ${cita.gestanteNombre}"
            b.tvNumeroControl.text  = "Control #${cita.numeroControl}"
            b.tvEstado.text         = cita.estado

            // Estado badge color
            val (estadoBg, estadoText) = when (cita.estado) {
                "Completada" -> Pair(0xFFDCFCE7.toInt(), 0xFF166534.toInt())
                "Cancelada"  -> Pair(0xFFFEE2E2.toInt(), 0xFF991B1B.toInt())
                "Confirmada" -> Pair(0xFFDBEAFE.toInt(), 0xFF1E3A5F.toInt())
                else         -> Pair(0xFFF3F4F6.toInt(), 0xFF4B5563.toInt())
            }
            b.tvEstado.setBackgroundColor(estadoBg)
            b.tvEstado.setTextColor(estadoText)

            // Tipo control → color for bar and badge
            val accentColor = tipoToColor(cita.tipoControl, b.root)

            b.viewColorBar.setBackgroundColor(accentColor)

            // Rounded square background for date badge
            b.llDateBadge.background = GradientDrawable().apply {
                shape = GradientDrawable.RECTANGLE
                cornerRadius = dpToPx(12f, b.root)
                setColor(accentColor)
            }
        }

        private fun tipoToColor(tipo: String, view: android.view.View): Int {
            val ctx = view.context
            return when (tipo) {
                "Control Gestacional"         -> 0xFF0D9488.toInt() // teal-600
                "Medicina General"            -> 0xFFEC4899.toInt() // pink-500
                "Ecografia", "Ecografia Control" -> 0xFF3B82F6.toInt() // blue-500
                "Laboratorio"                 -> 0xFFF97316.toInt() // orange-500
                "Nutricion"                   -> 0xFFA855F7.toInt() // purple-500
                "Control Prenatal"            -> 0xFFF43F5E.toInt() // rose-500
                else                          -> 0xFF6B7280.toInt() // gray-500
            }
        }

        private fun dpToPx(dp: Float, view: android.view.View): Float =
            dp * view.resources.displayMetrics.density
    }

    companion object {
        private val DIFF = object : DiffUtil.ItemCallback<CitaCalendario>() {
            override fun areItemsTheSame(o: CitaCalendario, n: CitaCalendario) = o.id == n.id
            override fun areContentsTheSame(o: CitaCalendario, n: CitaCalendario) = o == n
        }
    }
}
