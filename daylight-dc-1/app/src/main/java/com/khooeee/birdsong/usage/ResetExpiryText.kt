package com.khooeee.birdsong.usage

import android.text.format.DateFormat
import java.util.Date
import java.util.Locale

/** "Expires Nov 30, 11:35 AM" for a reset's expiry, given in epoch ms. */
fun resetExpiryText(expiresAt: Double): String {
    val pattern = DateFormat.getBestDateTimePattern(Locale.getDefault(), "MMMdjmm")
    return "Expires " + DateFormat.format(pattern, Date(expiresAt.toLong()))
}
