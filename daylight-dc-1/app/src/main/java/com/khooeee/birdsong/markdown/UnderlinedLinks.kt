package com.khooeee.birdsong.markdown

import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.TextLinkStyles
import androidx.compose.ui.text.style.TextDecoration

/** How links look in messages: underlined, since the screen has no color to set them apart. */
internal val UnderlinedLinks = TextLinkStyles(SpanStyle(textDecoration = TextDecoration.Underline))
