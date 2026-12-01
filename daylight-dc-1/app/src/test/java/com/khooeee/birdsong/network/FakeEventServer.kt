package com.khooeee.birdsong.network

import java.net.InetAddress
import java.net.ServerSocket
import java.net.Socket
import java.util.concurrent.CopyOnWriteArrayList
import kotlin.concurrent.thread
import okhttp3.HttpUrl.Companion.toHttpUrl

/** A loopback stand-in for the Mac: every stream opens with an empty rail, then stays open. */
class FakeEventServer : AutoCloseable {
    private val server = ServerSocket(0, 50, InetAddress.getLoopbackAddress())
    private val open = CopyOnWriteArrayList<Socket>()

    /** How many streams have been opened. */
    @Volatile
    var streams = 0
        private set

    val config = ServerConfig("birdsong://localhost", "http://127.0.0.1:${server.localPort}/".toHttpUrl(), "token")

    init {
        thread(isDaemon = true) {
            while (!server.isClosed) {
                val socket = runCatching { server.accept() }.getOrNull() ?: break
                open += socket
                streams++
                thread(isDaemon = true) { answer(socket) }
            }
        }
    }

    /** Drops every open stream and refuses new ones, as a Mac that went away. */
    override fun close() {
        server.close()
        open.forEach { runCatching { it.close() } }
    }

    private fun answer(socket: Socket) = runCatching {
        val reader = socket.getInputStream().bufferedReader()
        while (reader.readLine()?.isNotEmpty() == true) Unit
        val out = socket.getOutputStream()
        out.write(
            ("HTTP/1.1 200 OK\r\nContent-Type: text/event-stream\r\n\r\n" +
                "event: sessions\ndata: {\"pinned\":[],\"unpinned\":[]}\n\n").toByteArray(),
        )
        out.flush()
    }
}
