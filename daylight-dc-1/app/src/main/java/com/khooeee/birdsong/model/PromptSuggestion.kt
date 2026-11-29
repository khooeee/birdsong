package com.khooeee.birdsong.model

import kotlinx.serialization.Serializable

/** The agent's predicted next prompt. Each prediction has a new id, so the composer fills once per prediction. */
@Serializable
data class PromptSuggestion(val id: String, val text: String)
