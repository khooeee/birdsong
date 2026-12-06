package com.khooeee.birdsong.agenthealth

/** How the last update of one agent went, shown under its row until the dialog refreshes. */
data class AgentUpdateNote(val ok: Boolean, val message: String)
