package com.khooeee.birdsong.markdown

import androidx.compose.ui.layout.IntrinsicMeasurable
import androidx.compose.ui.layout.IntrinsicMeasureScope
import androidx.compose.ui.layout.Measurable
import androidx.compose.ui.layout.MeasurePolicy
import androidx.compose.ui.layout.MeasureResult
import androidx.compose.ui.layout.MeasureScope
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

/**
 * Lays out [MarkdownTableGrid]'s children: a header band, then `rows × columns` cells in reading order, then a rule
 * after every row and column but the last. Columns take their widest cell up to [maxColumn]; rows their tallest cell.
 */
class MarkdownTableGridPolicy(private val rows: Int, private val columns: Int, private val maxColumn: Dp) : MeasurePolicy {
    override fun MeasureScope.measure(measurables: List<Measurable>, constraints: Constraints): MeasureResult {
        val cells = measurables.subList(1, 1 + rows * columns)
        val rules = measurables.subList(1 + rows * columns, measurables.size)
        val line = line()
        val widths = widths(cells)
        val placed = cells.mapIndexed { index, cell -> cell.measure(Constraints.fixedWidth(widths[index % columns])) }
        val heights = List(rows) { row -> (0 until columns).maxOf { placed[row * columns + it].height } }
        val xs = widths.runningFold(0) { x, width -> x + width + line }
        val ys = heights.runningFold(0) { y, height -> y + height + line }
        val width = xs.last() - line
        val height = ys.last() - line
        val band = measurables.first().measure(Constraints.fixed(width, heights.first()))
        val rulesPlaced = rules.mapIndexed { index, rule ->
            rule.measure(if (index < rows - 1) Constraints.fixed(width, line) else Constraints.fixed(line, height))
        }
        return layout(width, height) {
            band.place(0, 0)
            placed.forEachIndexed { index, cell -> cell.place(xs[index % columns], ys[index / columns]) }
            rulesPlaced.forEachIndexed { index, rule ->
                if (index < rows - 1) rule.place(0, ys[index + 1] - line) else rule.place(xs[index - rows + 2] - line, 0)
            }
        }
    }

    override fun IntrinsicMeasureScope.maxIntrinsicWidth(measurables: List<IntrinsicMeasurable>, height: Int) =
        widths(cells(measurables)).sum() + line() * (columns - 1)

    override fun IntrinsicMeasureScope.minIntrinsicWidth(measurables: List<IntrinsicMeasurable>, height: Int) =
        maxIntrinsicWidth(measurables, height)

    override fun IntrinsicMeasureScope.maxIntrinsicHeight(measurables: List<IntrinsicMeasurable>, width: Int) =
        minIntrinsicHeight(measurables, width)

    override fun IntrinsicMeasureScope.minIntrinsicHeight(measurables: List<IntrinsicMeasurable>, width: Int): Int {
        val cells = cells(measurables)
        val widths = widths(cells)
        val heights = List(rows) { row -> (0 until columns).maxOf { cells[row * columns + it].minIntrinsicHeight(widths[it]) } }
        return heights.sum() + line() * (rows - 1)
    }

    private fun cells(measurables: List<IntrinsicMeasurable>) = measurables.subList(1, 1 + rows * columns)

    private fun Density.widths(cells: List<IntrinsicMeasurable>): List<Int> {
        val cap = maxColumn.roundToPx()
        return List(columns) { column ->
            (0 until rows).maxOf { row -> cells[row * columns + column].maxIntrinsicWidth(Constraints.Infinity) }.coerceAtMost(cap)
        }
    }

    private fun Density.line() = 1.dp.roundToPx()
}
