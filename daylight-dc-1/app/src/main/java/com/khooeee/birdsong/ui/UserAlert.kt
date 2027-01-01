package com.khooeee.birdsong.ui

/** An error to show in a dialog until dismissed. */
data class UserAlert(val title: String, val message: String) {
    constructor(title: String, error: Throwable) : this(title, error.message.orEmpty())
}
