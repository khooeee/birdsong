package com.khooeee.birdsong.network

import java.util.concurrent.atomic.AtomicInteger
import kotlin.time.Duration.Companion.seconds
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.withTimeout
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/** Pull to refresh's spinner waits on `refresh`, so it must return once the new stream is live or has failed. */
class EventSubscriptionRefreshTest {
    private val server = FakeEventServer()
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
    private val events = AtomicInteger()
    private val subscription = EventSubscription(BirdsongClient(server.config), listOf("events"), scope) {
        events.incrementAndGet()
    }

    @After
    fun tearDown() {
        scope.cancel()
        server.close()
    }

    @Test
    fun returnsOnceTheNewStreamOpens() = runBlocking {
        subscription.start()
        withTimeout(5.seconds) { subscription.state.first { it == StreamState.Live } }

        withTimeout(5.seconds) { subscription.refresh() }

        assertEquals(StreamState.Live, subscription.state.value)
        assertEquals(2, server.streams)
        assertEquals(2, events.get())
    }

    @Test
    fun returnsOnceTheReconnectFails() = runBlocking {
        subscription.start()
        withTimeout(5.seconds) { subscription.state.first { it == StreamState.Live } }
        server.close()

        withTimeout(5.seconds) { subscription.refresh() }

        assertTrue(subscription.state.value is StreamState.Offline)
    }

    @Test
    fun doesNothingWhileStopped() = runBlocking {
        withTimeout(5.seconds) { subscription.refresh() }

        assertEquals(0, server.streams)
        assertEquals(StreamState.Connecting(again = false), subscription.state.value)
    }
}
