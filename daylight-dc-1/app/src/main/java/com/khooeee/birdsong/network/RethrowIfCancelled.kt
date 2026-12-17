package com.khooeee.birdsong.network

import kotlinx.coroutines.CancellationException

/** Rethrows coroutine cancellation, so a `catch (e: Exception)` handles only real failures. */
fun Exception.rethrowIfCancelled() {
    if (this is CancellationException) throw this
}
