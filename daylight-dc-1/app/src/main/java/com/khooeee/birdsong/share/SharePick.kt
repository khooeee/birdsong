package com.khooeee.birdsong.share

/** The ticked row in the "Send to" list. */
sealed interface SharePick {
    data object NewSession : SharePick

    data class ToSession(val id: String) : SharePick
}
