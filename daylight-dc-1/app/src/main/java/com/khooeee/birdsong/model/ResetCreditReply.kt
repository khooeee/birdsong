package com.khooeee.birdsong.model

import kotlinx.serialization.Serializable

/** What the Mac's Codex said about a reset request, e.g. "reset" or "noCredit". */
@Serializable
data class ResetCreditReply(val outcome: String)
