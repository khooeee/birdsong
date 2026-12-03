package com.khooeee.birdsong.schedules

/** One schedule kind on the Mac, each with its own dialog, as on iOS. */
enum class ScheduleKind(val title: String) {
    Crons("CRONs"),
    Reminders("Reminders"),
}
