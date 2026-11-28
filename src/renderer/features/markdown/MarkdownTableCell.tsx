import type { ComponentPropsWithoutRef } from "react";
import type { ExtraProps } from "react-markdown";

/** A `th` or `td` whose content keeps its natural width up to a cap (see markdown.css),
    so a table with many columns scrolls sideways instead of squeezing every column. */
export function MarkdownTableCell({ node, children, ...props }: ComponentPropsWithoutRef<"td"> & ExtraProps) {
  const content = <span className="markdown-table-cell">{children}</span>;
  return node?.tagName === "th" ? <th {...props}>{content}</th> : <td {...props}>{content}</td>;
}
