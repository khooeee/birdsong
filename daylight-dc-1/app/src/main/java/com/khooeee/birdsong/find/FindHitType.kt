package com.khooeee.birdsong.find

/** A kind of match Find in History can show or hide, in button order. Mirrors desktop `findHitTypes.ts`. */
enum class FindHitType(val label: String) {
    Messages("Messages"),
    Thoughts("Thoughts"),
    Tools("Tools");

    companion object {
        /** Messages are what you and the agent said. Tools also covers the small notes between steps, such as "Auto-approved". */
        fun of(role: String): FindHitType = when (role) {
            "user", "assistant", "voice", "shell" -> Messages
            "thought" -> Thoughts
            else -> Tools
        }
    }
}
