package com.khooeee.birdsong.model

import kotlinx.serialization.Serializable

/** A tool call waiting for the user's approval while the Mac's agent permissions are set to Ask. */
@Serializable
data class PermissionRequest(
    val requestId: String,
    /** What the agent wants to do, such as "git push" or "Edit src/app.ts". */
    val title: String,
    /** The command it runs, or the files it changes. */
    val detail: String? = null,
    val options: List<Option> = emptyList(),
) {
    /** One of the agent's own choices. `kind` is allow_once, allow_always, reject_once or reject_always. */
    @Serializable
    data class Option(val optionId: String, val name: String, val kind: String = "")
}
