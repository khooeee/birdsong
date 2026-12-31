package com.khooeee.birdsong.transcript

/** Which picker a composer pill opens: the model, its reasoning effort or its speed. */
enum class ConfigCategory(val raw: String, val label: String) {
    Model("model", "Model"),
    Effort("thought_level", "Reasoning effort"),
    Speed("speed", "Speed"),
}
