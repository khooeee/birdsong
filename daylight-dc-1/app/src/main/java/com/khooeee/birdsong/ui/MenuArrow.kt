package com.khooeee.birdsong.ui

import androidx.compose.foundation.layout.size
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowDropDown
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp

/** The arrow at the end of a button that opens a menu, or a spinner while its choice is [loading]. */
@Composable
fun MenuArrow(loading: Boolean = false) {
    if (loading) {
        CircularProgressIndicator(Modifier.size(16.dp), strokeWidth = 2.dp)
    } else {
        Icon(Icons.Filled.ArrowDropDown, contentDescription = null)
    }
}
