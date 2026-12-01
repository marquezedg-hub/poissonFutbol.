app_android/app/src/main/java/com/poissonfutbol/app/MainActivity.kt
package com.poissonfutbol.app

import android.app.Activity
import android.os.Bundle
import android.graphics.Color
import android.view.Gravity
import android.view.ViewGroup
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast

class MainActivity : Activity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val scroll = ScrollView(this)

        val layout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(32, 40, 32, 40)
            setBackgroundColor(Color.rgb(245, 247, 250))
        }

        val titulo = TextView(this).apply {
            text = "POISSON FÚTBOL"
            textSize = 28f
            setTextColor(Color.rgb(20, 45, 75))
            gravity = Gravity.CENTER
            setPadding(0, 20, 0, 30)
        }

        layout.addView(titulo)

        agregarSeccion(layout, "ANÁLISIS DE FÚTBOL")
        agregarBoton(layout, "Calendario de partidos")
        agregarBoton(layout, "Buscar partido")
        agregarBoton(layout, "Análisis Poisson")

        agregarSeccion(layout, "SEGUIMIENTO")
        agregarBoton(layout, "Historial de pronósticos")
        agregarBoton(layout, "Evaluación de resultados")

        val pie = TextView(this).apply {
            text = "Motor matemático Poisson"
            textSize = 14f
            setTextColor(Color.GRAY)
            gravity = Gravity.CENTER
            setPadding(0, 35, 0, 10)
        }

        layout.addView(pie)

        scroll.addView(layout)
        setContentView(scroll)
    }

    private fun agregarSeccion(layout: LinearLayout, texto: String) {
        val titulo = TextView(this).apply {
            text = texto
            textSize = 18f
            setTextColor(Color.rgb(20, 45, 75))
            setPadding(0, 25, 0, 12)
        }

        layout.addView(titulo)
    }

    private fun agregarBoton(layout: LinearLayout, texto: String) {
        val boton = Button(this).apply {
            text = texto
            textSize = 16f
            isAllCaps = false
            setOnClickListener {
                Toast.makeText(
                    this@MainActivity,
                    "Sección en construcción",
                    Toast.LENGTH_SHORT
                ).show()
            }
        }

        layout.addView(
            boton,
            LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT
            )
        )
    }
}
