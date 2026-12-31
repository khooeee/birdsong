package com.khooeee.birdsong.model

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

/** The Mac's CPU and memory use over the last few seconds. */
@Serializable
data class SystemLoad(
    val cpu: Cpu,
    val memory: Memory,
    /** Sessions, busiest first, then Birdsong and everything else. */
    val rows: List<Row> = emptyList(),
) {
    /** How close the Mac is to slowing down. */
    @Serializable
    enum class Level {
        @SerialName("normal") Normal,
        @SerialName("high") High,
        @SerialName("critical") Critical,
    }

    @Serializable
    data class Cpu(val percent: Int, val level: Level = Level.Normal)

    @Serializable
    data class Memory(val percent: Int, val level: Level = Level.Normal, val usedBytes: Long, val totalBytes: Long)

    /** One line of the breakdown: a session with everything its agent started, Birdsong itself, or everything else. */
    @Serializable
    data class Row(
        /** Only for a session. */
        val sessionId: String? = null,
        val title: String,
        /** Share of the whole Mac. */
        val cpuPercent: Int,
        val memoryBytes: Long,
    )
}
