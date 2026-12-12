package com.khooeee.birdsong.model

import kotlinx.serialization.Serializable

/** A form from an agent or a request from Birdsong to approve a workflow result. */
@Serializable
data class AgentQuestion(
    val requestId: String,
    val message: String,
    val fields: List<Field>,
    val kind: String? = null,
) {
    @Serializable
    data class Field(
        val key: String,
        val kind: String,
        val title: String? = null,
        val description: String? = null,
        val options: List<Option>? = null,
        val multiple: Boolean = false,
        val otherKey: String? = null,
        val otherValue: String? = null,
        val required: Boolean = false,
    )

    @Serializable
    data class Option(val value: String, val label: String, val description: String? = null)
}
