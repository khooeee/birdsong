package com.khooeee.birdsong.ui.theme

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Shapes
import androidx.compose.ui.unit.dp

/**
 * The radius scale: 6dp for fields and menus, 10dp for rail rows, 16dp for cards and the composer. Buttons and pills
 * stay fully round (Material's own Full shape); dialogs keep a softer 24dp.
 */
val Shapes = Shapes(
    extraSmall = RoundedCornerShape(6.dp),
    small = RoundedCornerShape(10.dp),
    medium = RoundedCornerShape(16.dp),
    large = RoundedCornerShape(16.dp),
    extraLarge = RoundedCornerShape(24.dp),
)
