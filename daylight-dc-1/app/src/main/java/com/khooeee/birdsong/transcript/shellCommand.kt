package com.khooeee.birdsong.transcript

/**
 * The command a composer draft runs: a `!` as its first character switches the composer to the shell, which runs
 * the rest on the Mac. Null for an ordinary prompt; empty while only the `!` is typed.
 */
fun shellCommand(draft: String): String? = if (draft.startsWith("!")) draft.drop(1).trim() else null
