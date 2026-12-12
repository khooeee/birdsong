package com.khooeee.birdsong.transcript

import com.khooeee.birdsong.model.AgentQuestion
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put

/** The picked options and typed answers remain editable when the user moves between fields. */
internal data class QuestionDraft(
    val picks: Map<String, List<String>> = emptyMap(),
    val texts: Map<String, String> = emptyMap(),
) {
    fun choose(field: AgentQuestion.Field, value: String): QuestionDraft {
        if (!field.multiple) {
            return copy(picks = picks + (field.key to listOf(value)), texts = texts - listOfNotNull(field.otherKey))
        }
        val selected = picks[field.key].orEmpty()
        val updated = if (value in selected) selected - value else selected + value
        return copy(picks = picks + (field.key to updated))
    }

    fun type(field: AgentQuestion.Field, key: String, text: String): QuestionDraft {
        val updated = if (key == field.otherKey && !field.multiple) picks - field.key else picks
        return copy(picks = updated, texts = texts + (key to text))
    }

    fun number(field: AgentQuestion.Field): Double? =
        texts[field.key]?.trim()?.toDoubleOrNull()?.takeIf {
            it.isFinite() && (field.kind == "number" || it % 1.0 == 0.0)
        }

    /** Null while a required answer is missing or a typed number is invalid. */
    fun answer(fields: List<AgentQuestion.Field>): JsonObject? {
        val content = buildJsonObject {
            for (field in fields) {
                val selected = picks[field.key].orEmpty()
                val typed = texts[field.key]?.trim()?.takeIf { it.isNotEmpty() }
                when (field.kind) {
                    "choice" -> {
                        val other = field.otherKey?.let(texts::get)?.trim()?.takeIf { it.isNotEmpty() }
                        if (other != null && field.otherKey != null) put(field.otherKey, other)
                        if (field.multiple && selected.isNotEmpty()) {
                            put(field.key, JsonArray(selected.map(::JsonPrimitive)))
                        } else if (!field.multiple) {
                            val value = selected.firstOrNull() ?: field.otherValue?.takeIf { other != null }
                            if (value != null) put(field.key, value)
                        }
                    }
                    "boolean" -> selected.firstOrNull()?.let { put(field.key, it == "true") }
                    "text" -> typed?.let { put(field.key, it) }
                    "number", "integer" -> number(field)?.let { put(field.key, it) }
                }
            }
        }
        return content.takeIf {
            fields.all { field ->
                field.key in content || field.otherKey?.let(content::containsKey) == true ||
                    (!field.required && texts[field.key].isNullOrBlank())
            }
        }
    }
}
