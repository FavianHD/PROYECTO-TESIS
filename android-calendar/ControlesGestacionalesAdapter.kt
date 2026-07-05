package com.example.saludgestante.adapter

import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import androidx.core.content.ContextCompat
import androidx.recyclerview.widget.DiffUtil
import androidx.recyclerview.widget.ListAdapter
import androidx.recyclerview.widget.RecyclerView
import com.example.saludgestante.R
import com.example.saludgestante.model.ControlGestacional
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.util.Locale

class ControlesGestacionalesAdapter(
    private val onToggleExpand: (String) -> Unit
) : ListAdapter<ControlGestacional, ControlesGestacionalesAdapter.ViewHolder>(DIFF) {

    private var expandedIds: Set<String> = emptySet()

    fun setExpandedIds(ids: Set<String>) {
        expandedIds = ids
        notifyDataSetChanged()
    }

    inner class ViewHolder(view: View) : RecyclerView.ViewHolder(view) {
        val tvTitulo: TextView = view.findViewById(R.id.tvControlTitulo)
        val tvFecha: TextView = view.findViewById(R.id.tvControlFecha)
        val tvSemanas: TextView = view.findViewById(R.id.tvControlSemanas)
        val tvEstado: TextView = view.findViewById(R.id.tvControlEstado)
        val tvProfesional: TextView = view.findViewById(R.id.tvControlProfesional)
        val tvHora: TextView = view.findViewById(R.id.tvControlHora)
        val layoutDetalle: LinearLayout = view.findViewById(R.id.layoutControlDetalle)
        val ivChevron: ImageView = view.findViewById(R.id.ivControlChevron)
        val colorBar: View = view.findViewById(R.id.viewColorBar)
    }

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): ViewHolder {
        val v = LayoutInflater.from(parent.context)
            .inflate(R.layout.item_control_gestacional, parent, false)
        return ViewHolder(v)
    }

    override fun onBindViewHolder(holder: ViewHolder, position: Int) {
        val item = getItem(position)
        val ctx = holder.itemView.context

        // Title: "Control Gestacional #N"
        holder.tvTitulo.text = "Control Gestacional #${item.numeroControl}"

        // Date formatted: "15 de septiembre de 2026"
        holder.tvFecha.text = try {
            val date = LocalDate.parse(item.fecha)
            date.format(DateTimeFormatter.ofPattern("d 'de' MMMM 'de' yyyy", Locale("es", "PE")))
        } catch (_: Exception) {
            item.fecha
        }

        holder.tvSemanas.text = "Semanas: ${item.semanasGestacion}"
        holder.tvProfesional.text = item.profesional
        holder.tvHora.text = item.hora

        // Estado color + label
        val (estadoLabel, estadoColor) = when (item.estado) {
            "completada"  -> Pair("Completada", R.color.estado_completada)
            "confirmada"  -> Pair("Confirmada", R.color.estado_confirmada)
            "cancelada"   -> Pair("Cancelada",  R.color.estado_cancelada)
            else          -> Pair("Pendiente",  R.color.estado_pendiente)
        }
        holder.tvEstado.text = estadoLabel
        holder.tvEstado.setTextColor(ContextCompat.getColor(ctx, estadoColor))

        // Color bar left-side indicator
        val barColor = ContextCompat.getColor(ctx, R.color.colorControlGestacional)
        holder.colorBar.setBackgroundColor(barColor)

        // Expand/collapse
        val isExpanded = expandedIds.contains(item.id)
        holder.layoutDetalle.visibility = if (isExpanded) View.VISIBLE else View.GONE
        holder.ivChevron.rotation = if (isExpanded) 180f else 0f

        holder.itemView.setOnClickListener { onToggleExpand(item.id) }
    }

    companion object {
        val DIFF = object : DiffUtil.ItemCallback<ControlGestacional>() {
            override fun areItemsTheSame(a: ControlGestacional, b: ControlGestacional) = a.id == b.id
            override fun areContentsTheSame(a: ControlGestacional, b: ControlGestacional) = a == b
        }
    }
}
