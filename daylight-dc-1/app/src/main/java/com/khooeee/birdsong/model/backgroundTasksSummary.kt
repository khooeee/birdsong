package com.khooeee.birdsong.model

/** "2 background tasks running", "1 background task running · 2 finished", or how many finished once none runs. */
fun List<BackgroundTask>.summary(): String {
    val running = count { it.isRunning }
    val finished = size - running
    if (running == 0) {
        val noun = if (finished == 1) "task" else "tasks"
        return "$finished background $noun finished"
    }
    val noun = if (running == 1) "task" else "tasks"
    val base = "$running background $noun running"
    return if (finished > 0) "$base · $finished finished" else base
}
