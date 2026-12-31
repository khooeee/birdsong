package com.khooeee.birdsong.systemload

import java.util.Locale

private const val MB = 1024.0 * 1024
private const val GB = MB * 1024

/** "646 MB" or "21.1 GB", counted as the desktop does. */
fun formatMemory(bytes: Long): String =
    if (bytes < GB) "${(bytes / MB).toInt()} MB" else String.format(Locale.US, "%.1f GB", bytes / GB)
