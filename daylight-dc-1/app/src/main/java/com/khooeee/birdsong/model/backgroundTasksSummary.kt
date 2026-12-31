package com.khooeee.birdsong.model

/** "2 background tasks running", or how many finished once none runs. */
fun List<BackgroundTask>.summary(): String {
    val running = count { it.isRunning }
    val shown = if (running > 0) running else size
    val noun = if (shown == 1) "task" else "tasks"
    val verb = if (running > 0) "running" else "finished"
    return "$shown background $noun $verb"
}
