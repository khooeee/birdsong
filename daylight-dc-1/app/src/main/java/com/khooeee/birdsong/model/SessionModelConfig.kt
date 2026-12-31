package com.khooeee.birdsong.model

import kotlinx.serialization.Serializable

/** The agent's current model, reasoning effort and speed, as display names. */
@Serializable
data class SessionModelConfig(
    val model: String? = null,
    val effort: String? = null,
    /** Null when the model has no speeds to choose from, and from older Macs. */
    val speed: String? = null,
    /** A speed above the standard one, which costs more. */
    val faster: Boolean = false,
) {
    val isEmpty: Boolean get() = model == null && effort == null && speed == null
}
