package com.khooeee.birdsong.files

/**
 * Lays out JSON text with 2-space indents, or on one line. Only the whitespace between tokens changes: decoding and
 * encoding again would lose how numbers are written and drop duplicate keys. Throws [IllegalArgumentException], saying
 * where, if the JSON is invalid.
 */
class JsonFormatter(private val text: String, private val pretty: Boolean) {
    private val lineBreak = if ("\r\n" in text) "\r\n" else "\n"
    private val out = StringBuilder()
    private var at = 0

    fun format(): String {
        out.clear()
        at = 0
        value(0)
        skipSpace()
        if (at < text.length) fail()
        if (text.endsWith('\n')) out.append(lineBreak)
        return out.toString()
    }

    private fun value(depth: Int) {
        skipSpace()
        when (peek()) {
            '{' -> container('}', depth + 1)
            '[' -> container(']', depth + 1)
            '"' -> string()
            else -> literal()
        }
    }

    private fun container(close: Char, depth: Int) {
        if (depth > MAX_DEPTH) fail()
        copy()
        skipSpace()
        if (peek() == close) return copy()
        while (true) {
            breakLine(depth)
            if (close == '}') key()
            value(depth)
            skipSpace()
            if (peek() != ',') break
            copy()
        }
        if (peek() != close) fail()
        breakLine(depth - 1)
        copy()
    }

    private fun key() {
        skipSpace()
        string()
        skipSpace()
        if (peek() != ':') fail()
        copy()
        if (pretty) out.append(' ')
    }

    private fun string() {
        if (peek() != '"') fail()
        copy()
        while (true) {
            val char = peek()
            when {
                char == null || char < ' ' -> fail()
                char == '"' -> return copy()
                else -> copy()
            }
            if (char == '\\') escaped()
        }
    }

    /** What follows a backslash. */
    private fun escaped() {
        val char = peek()
        if (char == null || char !in "\"\\/bfnrtu") fail()
        copy()
        if (char == 'u') repeat(4) { copyIf { it in '0'..'9' || it in 'a'..'f' || it in 'A'..'F' } }
    }

    private fun literal() {
        val word = listOf("true", "false", "null").find { text.startsWith(it, at) }
        if (word != null) return repeat(word.length) { copy() }
        if (peek() == '-') copy()
        if (peek() == '0') copy() else digits()
        if (peek() == '.') {
            copy()
            digits()
        }
        if (peek() == 'e' || peek() == 'E') {
            copy()
            if (peek() == '+' || peek() == '-') copy()
            digits()
        }
    }

    private fun digits() {
        copyIf { it in '0'..'9' }
        while (peek() in '0'..'9') copy()
    }

    private fun peek(): Char? = text.getOrNull(at)

    private fun copy() {
        out.append(text[at++])
    }

    private fun copyIf(allowed: (Char) -> Boolean) {
        if (peek()?.let(allowed) != true) fail()
        copy()
    }

    private fun skipSpace() {
        while (peek()?.let { it in " \t\r\n" } == true) at++
    }

    private fun breakLine(depth: Int) {
        if (!pretty) return
        out.append(lineBreak)
        repeat(depth) { out.append("  ") }
    }

    private fun fail(): Nothing {
        val before = text.substring(0, at)
        val line = before.count { it == '\n' } + 1
        val column = before.length - before.lastIndexOf('\n')
        throw IllegalArgumentException("Invalid JSON at line $line, column $column.")
    }

    private companion object {
        const val MAX_DEPTH = 500
    }
}
