package com.khooeee.birdsong.share

import com.khooeee.birdsong.images.PromptImage

/** What another app shared: a link, some text and up to [MAX_IMAGES] screenshots or photos. */
data class SharedItems(val link: Link? = null, val text: String? = null, val images: List<PromptImage> = emptyList()) {
    /** A web address, under the page title when the app sends one. */
    data class Link(val url: String, val title: String?)

    val isEmpty: Boolean get() = link == null && text == null && images.isEmpty()

    companion object {
        /** As many as the composer's photo picker takes. */
        const val MAX_IMAGES = 5
    }
}
