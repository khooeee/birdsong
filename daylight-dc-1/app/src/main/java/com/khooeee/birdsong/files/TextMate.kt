package com.khooeee.birdsong.files

import android.content.Context
import io.github.rosemoe.sora.langs.textmate.TextMateColorScheme
import io.github.rosemoe.sora.langs.textmate.TextMateLanguage
import io.github.rosemoe.sora.langs.textmate.registry.FileProviderRegistry
import io.github.rosemoe.sora.langs.textmate.registry.GrammarRegistry
import io.github.rosemoe.sora.langs.textmate.registry.ThemeRegistry
import io.github.rosemoe.sora.langs.textmate.registry.model.ThemeModel
import io.github.rosemoe.sora.langs.textmate.registry.provider.AssetsFileResolver
import io.github.rosemoe.sora.widget.schemes.EditorColorScheme
import org.eclipse.tm4e.core.registry.IThemeSource

/** The bundled TextMate grammars and Quiet Light theme (assets/textmate), loaded once, and a grammar per file name. */
object TextMate {
    private const val THEME = "quietlight"

    @Volatile
    var isLoaded = false
        private set

    /** Slow the first time (it parses every grammar), so call it off the main thread. */
    fun load(context: Context) {
        if (isLoaded) return
        synchronized(this) {
            if (isLoaded) return
            val files = FileProviderRegistry.getInstance()
            files.addFileProvider(AssetsFileResolver(context.applicationContext.assets))
            val themePath = "textmate/$THEME.json"
            val theme = ThemeModel(IThemeSource.fromInputStream(files.tryGetInputStream(themePath), themePath, null), THEME)
            ThemeRegistry.getInstance().loadTheme(theme)
            ThemeRegistry.getInstance().setTheme(THEME)
            GrammarRegistry.getInstance().loadGrammars("textmate/languages.json")
            isLoaded = true
        }
    }

    /** A fresh scheme for each editor, which owns it. */
    fun colorScheme(): EditorColorScheme = TextMateColorScheme.create(ThemeRegistry.getInstance())

    /** A fresh language for each editor, or null for plain text. */
    fun language(fileName: String): TextMateLanguage? =
        scopeName(fileName)?.let { runCatching { TextMateLanguage.create(it, false) }.getOrNull() }

    /** Markdown and plain text read better without a gutter. */
    fun showsLineNumbers(fileName: String): Boolean = scopeName(fileName).let { it != null && it != "text.html.markdown" }

    private fun scopeName(fileName: String): String? = when (fileName.substringAfterLast('.', "").lowercase()) {
        "md", "markdown", "mdx" -> "text.html.markdown"
        "json" -> "source.json"
        "jsonc" -> "source.json.comments"
        "js", "mjs", "cjs" -> "source.js"
        "jsx" -> "source.js.jsx"
        "ts", "mts", "cts" -> "source.ts"
        "tsx" -> "source.tsx"
        "py" -> "source.python"
        "sh", "bash", "zsh" -> "source.shell"
        "yml", "yaml" -> "source.yaml"
        "swift" -> "source.swift"
        "kt", "kts" -> "source.kotlin"
        "java" -> "source.java"
        "css" -> "source.css"
        "html", "htm" -> "text.html.basic"
        "xml", "plist", "svg" -> "text.xml"
        "go" -> "source.go"
        "rs" -> "source.rust"
        "rt" -> "source.rattle"
        "antt" -> "source.antt"
        else -> null
    }
}
