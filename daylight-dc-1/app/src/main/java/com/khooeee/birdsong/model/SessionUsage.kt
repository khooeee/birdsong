package com.khooeee.birdsong.model

import java.util.Locale
import kotlin.math.roundToLong
import kotlinx.serialization.Serializable

/** Context window tokens the agent reports for the session. */
@Serializable
data class SessionUsage(val used: Double = 0.0, val size: Double = 0.0) {
    /** Share of the window used, as the Mac's composer shows it: `12.3%`. */
    val percent: String
        get() = String.format(Locale.ROOT, "%.1f%%", if (size > 0) used / size * 100 else 0.0)

    /** Tokens used of the window: `12k / 200k`. */
    val detail: String get() = "${tokens(used)} / ${tokens(size)}"

    private fun tokens(n: Double): String {
        val (value, unit) = if (n >= 1_000_000) n / 1_000_000 to "m" else n / 1000 to "k"
        val rounded = (value * 10).roundToLong() / 10.0
        val text = if (rounded % 1.0 == 0.0) rounded.toLong().toString() else String.format(Locale.ROOT, "%.1f", rounded)
        return text + unit
    }
}
