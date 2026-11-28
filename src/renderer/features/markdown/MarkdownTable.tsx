import { useState, type ComponentPropsWithoutRef } from "react";
import type { ExtraProps } from "react-markdown";
import { MarkdownTableModal } from "./MarkdownTableModal";
import { tableShape } from "./tableShape";

/** Body rows shown inline; must match the `nth-child` cutoff in markdown.css. */
const PREVIEW_ROWS = 7;

/** A GFM table. Past seven body rows it shows the first seven and a "More..." row that opens the whole table. */
export function MarkdownTable({ node, children }: ComponentPropsWithoutRef<"table"> & ExtraProps) {
  const [open, setOpen] = useState(false);
  const { rows, columns } = tableShape(node);
  const clipped = rows > PREVIEW_ROWS;

  return (
    <div className={`markdown-table${clipped ? " clipped" : ""}`}>
      <table>
        {children}
        {clipped ? (
          <tfoot>
            <tr>
              <td colSpan={columns} className="markdown-table-more">
                <button type="button" aria-label={`Show all ${rows} rows`} onClick={() => setOpen(true)}>
                  More...
                </button>
              </td>
            </tr>
          </tfoot>
        ) : null}
      </table>
      {open ? <MarkdownTableModal rows={rows} onClose={() => setOpen(false)}>{children}</MarkdownTableModal> : null}
    </div>
  );
}
