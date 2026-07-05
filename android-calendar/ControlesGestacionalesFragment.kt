package com.example.saludgestante.ui

import android.os.Bundle
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.ProgressBar
import android.widget.TextView
import androidx.fragment.app.Fragment
import androidx.fragment.app.viewModels
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.lifecycleScope
import androidx.lifecycle.repeatOnLifecycle
import androidx.recyclerview.widget.LinearLayoutManager
import androidx.recyclerview.widget.RecyclerView
import com.example.saludgestante.R
import com.example.saludgestante.adapter.ControlesGestacionalesAdapter
import com.example.saludgestante.viewmodel.ControlesGestacionalesViewModel
import com.example.saludgestante.viewmodel.ControlesUiState
import kotlinx.coroutines.launch

/**
 * Fragment that shows all "Control Gestacional" appointments
 * for the currently logged-in gestante.
 *
 * Usage — add to your NavGraph or load via FragmentTransaction:
 *   supportFragmentManager.beginTransaction()
 *       .replace(R.id.container, ControlesGestacionalesFragment())
 *       .addToBackStack(null)
 *       .commit()
 *
 * Token is read from SharedPreferences key "app_token".
 */
class ControlesGestacionalesFragment : Fragment() {

    private val viewModel: ControlesGestacionalesViewModel by viewModels()

    private lateinit var adapter: ControlesGestacionalesAdapter
    private lateinit var recycler: RecyclerView
    private lateinit var progressBar: ProgressBar
    private lateinit var tvEmpty: TextView
    private lateinit var tvError: TextView

    override fun onCreateView(
        inflater: LayoutInflater, container: ViewGroup?, savedInstanceState: Bundle?
    ): View = inflater.inflate(R.layout.fragment_controles_gestacionales, container, false)

    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)

        recycler     = view.findViewById(R.id.rvControlesGestacionales)
        progressBar  = view.findViewById(R.id.pbControles)
        tvEmpty      = view.findViewById(R.id.tvControlesEmpty)
        tvError      = view.findViewById(R.id.tvControlesError)

        adapter = ControlesGestacionalesAdapter { id -> viewModel.toggleExpand(id) }
        recycler.layoutManager = LinearLayoutManager(requireContext())
        recycler.adapter = adapter

        // Observe expanded state to re-bind without reload
        viewLifecycleOwner.lifecycleScope.launch {
            viewLifecycleOwner.repeatOnLifecycle(Lifecycle.State.STARTED) {
                viewModel.expandedIds.collect { ids ->
                    adapter.setExpandedIds(ids)
                }
            }
        }

        // Observe data state
        viewLifecycleOwner.lifecycleScope.launch {
            viewLifecycleOwner.repeatOnLifecycle(Lifecycle.State.STARTED) {
                viewModel.uiState.collect { state ->
                    when (state) {
                        is ControlesUiState.Loading -> {
                            progressBar.visibility = View.VISIBLE
                            recycler.visibility    = View.GONE
                            tvEmpty.visibility     = View.GONE
                            tvError.visibility     = View.GONE
                        }
                        is ControlesUiState.Success -> {
                            progressBar.visibility = View.GONE
                            tvError.visibility     = View.GONE
                            if (state.controles.isEmpty()) {
                                tvEmpty.visibility  = View.VISIBLE
                                recycler.visibility = View.GONE
                            } else {
                                tvEmpty.visibility  = View.GONE
                                recycler.visibility = View.VISIBLE
                                adapter.submitList(state.controles)
                            }
                        }
                        is ControlesUiState.Error -> {
                            progressBar.visibility = View.GONE
                            recycler.visibility    = View.GONE
                            tvEmpty.visibility     = View.GONE
                            tvError.visibility     = View.VISIBLE
                            tvError.text           = state.message
                        }
                    }
                }
            }
        }

        // Load token from SharedPreferences and fetch data
        val prefs = requireContext().getSharedPreferences("saludgestante_prefs", 0)
        val token = prefs.getString("app_token", "") ?: ""
        if (token.isNotBlank()) {
            viewModel.loadControles(token)
        } else {
            tvError.visibility = View.VISIBLE
            tvError.text = "Sesión no iniciada"
            progressBar.visibility = View.GONE
        }
    }
}
