package com.khooeee.birdsong.voice

/** What VoiceController needs from a voice peer: WebRTC to Inworld (VoicePeer) or a socket to the Mac's direct pipeline (DirectVoicePeer). */
interface VoicePeerLink {
    var onOpen: ((VoicePeerLink) -> Unit)?

    /** Once per peer: the call closed, failed, never connected, or dropped for too long. */
    var onEnded: ((VoicePeerLink, String) -> Unit)?

    /** Activity changes or realtime event types the agent sends. */
    var onEvent: ((VoicePeerLink, String) -> Unit)?

    /** The Mac refused to (re)start voice: stopped or moved meanwhile. Don't retry. */
    var onRefused: ((VoicePeerLink, String?) -> Unit)?

    fun setMicPaused(paused: Boolean)
    fun close()
}
