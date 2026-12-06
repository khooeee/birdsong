package com.khooeee.birdsong.network

import com.khooeee.birdsong.model.SnoozePrompts
import kotlinx.serialization.json.JsonObjectBuilder
import kotlinx.serialization.json.put

/** Adds a snooze request's wake prompts under the control API's field names; the Mac drops empty ones. */
internal fun JsonObjectBuilder.putSnoozePrompts(prompts: SnoozePrompts) {
    prompts.prompt?.let { put("prompt", it) }
    prompts.ifPassed?.let { put("promptIfPassed", it) }
    prompts.ifFailed?.let { put("promptIfFailed", it) }
}
