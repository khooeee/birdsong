package com.khooeee.birdsong.transcript

import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.ui.text.input.KeyboardCapitalization

/** Shell commands are typed as written: no capitals, corrections or suggestions. */
val ShellKeyboard = KeyboardOptions(capitalization = KeyboardCapitalization.None, autoCorrectEnabled = false)
