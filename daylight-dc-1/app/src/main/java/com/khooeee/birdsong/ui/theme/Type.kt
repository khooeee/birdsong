package com.khooeee.birdsong.ui.theme

import androidx.compose.material3.Typography
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp

private val Default = Typography()

/**
 * Material's type scale, larger and with more air for reading at arm's length on a paper-like screen: prose at 17sp
 * on a 1.5 line height, and medium or semibold weights wherever a label has to stand out without color.
 */
val Typography = Typography(
    headlineMedium = Default.headlineMedium.copy(fontWeight = FontWeight.SemiBold),
    bodyLarge = Default.bodyLarge.copy(fontSize = 17.sp, lineHeight = 26.sp, letterSpacing = 0.2.sp),
    bodyMedium = Default.bodyMedium.copy(fontSize = 15.sp, lineHeight = 22.sp, letterSpacing = 0.15.sp),
    titleMedium = Default.titleMedium.copy(fontWeight = FontWeight.SemiBold),
    titleLarge = TextStyle(fontSize = 22.sp, lineHeight = 28.sp, fontWeight = FontWeight.SemiBold),
    labelLarge = Default.labelLarge.copy(fontSize = 15.sp, lineHeight = 20.sp, fontWeight = FontWeight.SemiBold),
    labelMedium = Default.labelMedium.copy(fontSize = 13.sp, lineHeight = 18.sp),
)
