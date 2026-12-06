package com.khooeee.birdsong.model

import kotlinx.serialization.Serializable

/** One agent's CLI on the Mac: install, versions, sign-in and how to update it. */
@Serializable
data class AgentHealth(
    val agent: String,
    val name: String,
    /** Absent when the CLI is not installed. */
    val path: String? = null,
    /** How the CLI was installed, e.g. "Homebrew cask claude-code". */
    val source: String? = null,
    val version: String? = null,
    val latestVersion: String? = null,
    /** Absent when the installed and latest versions could not be compared. */
    val updateAvailable: Boolean? = null,
    /** The ACP adapter bundled with Birdsong, for agents that use one. */
    val adapterVersion: String? = null,
    val signIn: AgentSignIn,
    /** What Update runs on the Mac; absent when Birdsong cannot update this install. */
    val updateCommand: String? = null,
    /** Run in a terminal on the Mac to sign in. */
    val loginCommand: String,
)
