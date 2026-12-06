package com.khooeee.birdsong.model

import kotlinx.serialization.Serializable

/** The desktop's current draft. The revision increases whenever its text changes. */
@Serializable
data class ComposerDraft(val text: String, val revision: Long)
