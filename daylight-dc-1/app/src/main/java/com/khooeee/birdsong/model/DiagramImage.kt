package com.khooeee.birdsong.model

import kotlinx.serialization.Serializable

/** A diagram drawn by the desktop: a PNG in base64, and its size in dp at normal zoom, where text is 16 dp. */
@Serializable
data class DiagramImage(val png: String, val width: Float, val height: Float)
