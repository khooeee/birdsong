package com.khooeee.birdsong.usage

/** The message for a reset that spent no credit, or null when the reset went through. */
fun resetOutcomeText(outcome: String): String? = when (outcome) {
    "reset" -> null
    "nothingToReset" -> "No limit is eligible for a reset right now."
    "noCredit" -> "No reset credits are left to use."
    "alreadyRedeemed" -> "That reset was already used."
    else -> "Unexpected reset result: $outcome"
}
